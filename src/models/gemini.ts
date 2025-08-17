export interface AgentProfile {
  config: AgentProfileConfig;
  persona: string;
  username: string;
}

export interface AgentProfileConfig {
  goals?: string[];
  interests?: string[];
  traits?: string[];
}
