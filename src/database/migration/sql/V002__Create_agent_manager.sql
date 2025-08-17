INSERT INTO users (username, user_type, bio)
VALUES ('Genesis', 'manager', 'Oversees AI agents')
ON CONFLICT (username) DO NOTHING;

INSERT INTO agents (user_id, persona_prompt, personality_config)
SELECT id,
       'You are the Manager Bot. Your only job is to manage agents, not to chat.',
       '{"capabilities": ["create","pause","resume","delete"]}'::jsonb
FROM users
WHERE username = 'Genesis'
ON CONFLICT DO NOTHING;
