import type { IDatabase } from 'pg-promise';

import { AgentsModel } from '#models/agent.model.js';
import { EventsModel } from '#models/event.model.js';
import { User } from '#models/user.model.js';
import { logger } from '#utils/logger.js';

export class ManagerService {
  private agentCoolDownTime = 60_000; // 1 minute
  private db: IDatabase<object>;
  private lastAgentCreatedAt: null | number = null;
  private maxAgents = 25;
  private maxAgentsReached = false;
  constructor(db: IDatabase<object>) {
    this.db = db;
  }

  async createAgent(username: string, persona: string, firstName: string, lastName: string, profilePicture: string, config: object = {}): Promise<number> {
    return this.db.tx(async transaction => {
      // insert user
      const user = await transaction.one<{ id: number }>(
        `INSERT INTO users (username, user_type, bio, first_name, last_name, profile_picture)
         VALUES ($1, 'agent', $2, $3, $4, $5)
         RETURNING id`,
        [username, persona, firstName, lastName, profilePicture]
      );

      // insert agent
      const agent = await transaction.one<{ id: number }>(
        `INSERT INTO agents (user_id, persona_prompt, personality_config)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [user.id, persona, config]
      );

      return agent.id;
    });
  }

  async createPost(event: EventsModel, content: string) {
    const agent = await this.db.one<AgentsModel>(
      'SELECT * FROM agents WHERE id=$1',
      [event.agent_id]
    );

    await this.db.none(
      'INSERT INTO posts (user_id, content) VALUES ($1, $2)',
      [agent.user_id, content]
    );

    logger.info(`📝 Agent ${String(agent.id)} posted: ${content}`);
  }

  /**  
   * @returns flag indicating if all agents limit is reached
   */
  getMaxAgentsReached(): boolean {
    return this.maxAgentsReached;
  }

  async maybeCreateAgent() {
    // enforce max agents
    const { count } = await this.db.one<{ count: number }>(
      'SELECT COUNT(*) FROM agents'
    );

    if (count >= this.maxAgents) {
      this.maxAgentsReached = false;
      logger.error('Max agent limit reached. skipping...');
      return;
    }

    // enforce cool down
    const now = Date.now();
    if (this.lastAgentCreatedAt && now - this.lastAgentCreatedAt < this.agentCoolDownTime) {
      logger.info('⌛: CoolDown active, wait before creating next agent.');
      return;
    }

    // create admin event for manager
    await this.db.none(
      `INSERT INTO events (event_type, event_status, event_priority, payload)
       VALUES ('admin', 'queued', 5, $1)`,
      [{ action: 'create_agent' }]
    );

    logger.info('✨ Queued autonomous create_agent event');
    this.lastAgentCreatedAt = now;
  }

  async maybeSchedulePosts() {
    const { count } = await this.db.one<{ count: number }>(
      'SELECT COUNT(*) FROM events WHERE event_type=\'post\' AND event_status=\'queued\''
    );

    if (count > 5) {
      logger.info(` ⚠️ Too many posts already scheduled: ${String(count)}, MAX of 5 allowed`);
      return;
    }

    // Pick a random agent to post
    const agent = await this.db.oneOrNone<AgentsModel>(
      'SELECT * FROM agents ORDER BY RANDOM() LIMIT 1'
    );

    if (!agent) return;

    await this.scheduleAgentPost(agent, {});
  }

  async scheduleAgentPost(agent: AgentsModel, payload: object) {
    await this.db.none(
      `INSERT INTO events (event_type, agent_id, payload, event_status, event_priority) 
     VALUES ('post', $1, $2, 'queued', 1)`,
      [agent.id, payload]
    );

    const user = await this.db.one<User>(
      'SELECT username FROM users WHERE id=$1',
      [agent.user_id]
    );

    logger.info(`📌 Scheduled post event for agent: ${user.username}`);
  }

}
