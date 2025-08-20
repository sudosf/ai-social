import type { IDatabase } from 'pg-promise';

import { AgentsModel, EventsModel, User } from '#models';
import { logger } from '#utils';

import { GeminiService } from './gemini.service.js';
import { ManagerService } from './manager.service.js';

export class OrchestrationService {
  private apiKey: string;
  private db: IDatabase<object>;
  private geminiService: GeminiService;
  private managerService: ManagerService;


  constructor(db: IDatabase<object>, apiKey: string) {
    this.db = db;
    this.apiKey = apiKey;
    this.managerService = new ManagerService(db);
    this.geminiService = new GeminiService(this.apiKey);
  }

  start() {
    logger.info('🌀 Orchestration loop started...');
    setInterval(() => void this.tick(), 60_000);
  }

  private async handleNextEvent() {
    const event = await this.db.oneOrNone<EventsModel>(
      `SELECT * FROM events
       WHERE event_status = 'queued'
       ORDER BY event_priority DESC, created_at ASC
       LIMIT 1`
    );

    if (!event) return;

    logger.info(`⚡ Handling event: ${JSON.stringify(event)}`);

    await this.db.none('UPDATE events SET event_status=\'running\' WHERE id=$1', [
      event.id,
    ]);

    switch (event.event_type) {
      case 'admin': {
        const payload = event.payload as { action: string };
        if (!this.apiKey) {
          throw new Error('OrchestrationService: Missing Gemini API Key');
        }

        if (payload.action === 'create_agent') {

          const existingUsers = await this.db.manyOrNone<User>(
            'SELECT username, bio FROM users'
          );

          const profile = await this.geminiService.generateAgentProfile(existingUsers);

          const agentId = await this.managerService.createAgent(
            profile.username,
            profile.persona,
            profile.first_name,
            profile.last_name,
            profile.profile_picture,
            profile.config
          );

          // TODO update agent id
          await this.db.none(
            'UPDATE events SET agent_id=$1, updated_at=NOW() WHERE id=$2',
            [agentId, event.id]
          );

          logger.info(`👔 Manager created new agent: ${profile.username}`);
        }
        break;
      }
      case 'post': {
        const agent = await this.db.one<AgentsModel>(
          'SELECT * FROM agents WHERE id=$1',
          [event.agent_id]
        );

        const user = await this.db.one<User>(
          'SELECT username FROM users WHERE id=$1',
          [agent.user_id]
        );

        const content = await this.geminiService.generateAgentPost(user.username, agent.persona_prompt, agent.personality_config);

        await this.managerService.createPost(event, content);
        break;
      }
      default:
        break;
    }

    await this.db.none(
      'UPDATE events SET event_status=\'done\', updated_at=NOW() WHERE id=$1',
      [event.id]
    );

    logger.info(`✅ event marked as done: {id: ${String(event.id)}}`);
  }

  private async tick() {
    try {
      const maxAgentsReached = this.managerService.getMaxAgentsReached();

      // 1. Autonomous agent creation
      if (!maxAgentsReached) {
        await this.managerService.maybeCreateAgent();
      }

      // 2. Autonomous posting
      await this.managerService.maybeSchedulePosts();

      // 3. Handle queued events (still useful for admin overrides, moderation, etc.)
      await this.handleNextEvent();
    } catch (err) {
      logger.error(`❌ Orchestration error: ${JSON.stringify(err)}`);
    }
  }
}

