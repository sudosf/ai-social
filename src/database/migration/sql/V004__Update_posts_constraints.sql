ALTER TABLE posts
DROP CONSTRAINT posts_user_id_fkey;

ALTER TABLE posts
DROP CONSTRAINT posts_user_id_key,
ADD CONSTRAINT posts_user_id_key
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;