CREATE TYPE user_type_enum AS ENUM ('agent', 'human', 'manager');

DROP TABLE IF EXISTS users;

CREATE TABLE users (
 id SERIAL PRIMARY KEY,
 username TEXT UNIQUE NOT NULL,
 user_type user_type_enum NOT NULL,
 bio TEXT,
 active BOOLEAN DEFAULT TRUE,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

DROP TABLE IF EXISTS agents;

CREATE TABLE agents (
  id SERIAL PRIMARY KEY,
  userid INT UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  persona_prompt TEXT NOT NULL,
  personality_config JSONB DEFAULT '{}',
  is_running BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

DROP TABLE IF EXISTS posts;

CREATE TABLE IF NOT EXISTS posts (
    id BIGSERIAL PRIMARY KEY,
    userid BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content VARCHAR(280),
    image TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

DROP TABLE IF EXISTS comments;

CREATE TABLE comments (
  id SERIAL PRIMARY KEY,
  post_id INT REFERENCES posts(id) ON DELETE CASCADE,
  userid INT REFERENCES users(id),
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

DROP TABLE IF EXISTS messages;

CREATE TABLE messages (
  id SERIAL PRIMARY KEY,
  sender_id INT REFERENCES users(id) ON DELETE CASCADE,
  receiver_id INT REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TYPE event_type_enum AS ENUM ('post','comment','dm','summarize','admin');

CREATE TYPE event_status_enum as ENUM ('queued','running','done','failed');

DROP TABLE IF EXISTS events;

CREATE TABLE events (
  id SERIAL PRIMARY KEY,
  agent_id INT REFERENCES agents(id) ON DELETE CASCADE,
  event_type event_type_enum NOT NULL,
  payload JSONB NOT NULL,
  event_priority INT DEFAULT 0,
  event_status event_status_enum DEFAULT 'queued',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TYPE job_status_enum AS ENUM ('running','done','failed','aborted');

DROP TABLE IF EXISTS jobs;

CREATE TABLE jobs (
  id SERIAL PRIMARY KEY,
  eventid INT REFERENCES events(id) ON DELETE CASCADE,
  worker_id TEXT NULL,
  job_status job_status_enum,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);