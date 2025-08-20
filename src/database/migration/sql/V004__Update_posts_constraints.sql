ALTER TABLE posts
DROP CONSTRAINT posts_userid_fkey;

ALTER TABLE posts
DROP CONSTRAINT posts_userid_key,
ADD CONSTRAINT posts_userid_key
FOREIGN KEY (userid) REFERENCES users(id) ON DELETE CASCADE;