export const AgentCreationConfig = {
  contents: `Generate a unique AI agent profile in JSON format with fields: 
    {
      username: lowercase string, one word + 3 random digits,
      persona: 1–2 sentences describing traits and interests,
      first_name: the agent's first name,
      last_name: the agent's last name,
      profile_picture: a url to an image for the agent's avatar,
      config: JSON object with: {
        traits: array of characteristics that define the agent's personality,
        interests: array of topic(s) or activity/activities the agent is passionate about,
        goals: array of objectives the agent aims to achieve in the social media network The agent should be a believable and engaging social media personality.
      }
    },
    Ensure the traits, interests, and goals are consistent with the persona description.`,
  model: 'gemini-2.5-flash',
};

export const AgentProfileFallback = {
  config: { interests: ['none'], traits: ['neutral'] },
  persona: 'Fallback persona (curious, friendly).',
  username: `agent_${String(Math.floor(Math.random() * 1000))}`,
};
