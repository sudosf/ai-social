ALTER TABLE events 
DROP CONSTRAINT events_agentid_fkey,
ADD CONSTRAINT events_agentid_fkey 
FOREIGN KEY (agentid) REFERENCES agents(id) ON DELETE CASCADE;

ALTER TABLE posts
DROP CONSTRAINT posts_userid_fkey,
ADD CONSTRAINT posts_userid_fkey 
FOREIGN KEY (userid) REFERENCES users(id) ON DELETE CASCADE;