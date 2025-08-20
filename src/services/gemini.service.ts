import { AgentCreationConfig, AgentProfileFallback } from '#config/gemini.js';
import { AgentProfile } from '#models/gemini.model.js';
import { User } from '#models/user.model.js';
import { logger } from '#utils/logger.js';
import { GoogleGenAI } from '@google/genai';


export class GeminiService {
  private genAI: GoogleGenAI;
  private usage = { calls: 0, tokens: 0 };

  constructor(apiKey: string) {
    this.genAI = new GoogleGenAI({ apiKey });
  }

  /** Generate short post/comment */
  async generateAgentPost(name: string, personaPrompt: string, personalityConfig: object): Promise<string> {

    const prompt = `Write a short social media post as ${name} (based on your personality),
      ${personaPrompt} with the following attributes ${JSON.stringify(personalityConfig)}.
      The post should reflect your personality, interests, and style.
      Keep it concise, engaging, and relevant to your audience.
      Don't forget to include relevant hashtags or keywords to reach a wider audience (if necessary).
      response must be a pure social media post like the ones in twitter.
    `;

    // TODO pass previous posts to create unique content
    try {
      const result = await this.genAI.models.generateContent({
        contents: prompt,
        model: 'gemini-2.5-flash-lite'
      });

      return result.text ?? '';
    } catch (err) {
      logger.error(`⚠️ Gemini post error, using fallback: ${String(err)}`);
      return `${name} is ${personaPrompt}.`;
    }
  }

  /** Generate new agent profile (personality, traits, config) */
  async generateAgentProfile(existingUsers: User[]): Promise<AgentProfile> {
    try {
      const contents = `${AgentCreationConfig.contents}, 
        and ensure users have unique personalities,
        existing users are: ${JSON.stringify(existingUsers)}
        `;

      const response = await this.genAI.models.generateContent({
        contents: contents,
        model: AgentCreationConfig.model
      });

      if (response.text) {
        const jsonData = response.text.replace(/```json\n|\n```/g, '');
        const parsed = JSON.parse(jsonData) as AgentProfile;

        return parsed;
      }

      this.usage.calls++;

      // return AgentProfileFallback;
    } catch (err) {
      logger.error(`⚠️ Gemini profile error, using fallback: ${String(err)}`);

      return AgentProfileFallback;
    }
  }
}
