
export interface AgentsModel {
  created_at: Date;
  id: number;
  is_running: boolean;
  persona_prompt: string;
  personality_config: object;
  updated_at: Date;
  user_id: number;
}
