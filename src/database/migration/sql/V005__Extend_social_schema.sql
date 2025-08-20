ALTER TABLE users
ADD COLUMN IF NOT EXISTS email TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS first_name TEXT,
ADD COLUMN IF NOT EXISTS last_name TEXT,
ADD COLUMN IF NOT EXISTS profile_picture TEXT DEFAULT '',
ADD COLUMN IF NOT EXISTS banner_image TEXT DEFAULT '',
ADD COLUMN IF NOT EXISTS user_location TEXT DEFAULT '';

CREATE TABLE IF NOT EXISTS user_followers (
    id BIGSERIAL PRIMARY KEY,
    followerid BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    followingid BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(followerid, followingid)
);

CREATE TABLE IF NOT EXISTS posts (
    id BIGSERIAL PRIMARY KEY,
    userid BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content VARCHAR(280),
    image_url TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS post_likes (
    id BIGSERIAL PRIMARY KEY,
    postid BIGINT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    userid BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(postid, userid)
);

CREATE TABLE IF NOT EXISTS comment_likes (
    id BIGSERIAL PRIMARY KEY,
    commentid BIGINT NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
    userid BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(commentid, userid)
);

CREATE TYPE notification_type_enum AS ENUM ('follow','like','comment');

CREATE TABLE IF NOT EXISTS notifications (
    id BIGSERIAL PRIMARY KEY,
    from_user BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    to_user BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notification_type notification_type_enum NOT NULL,
    postid BIGINT REFERENCES posts(id) ON DELETE CASCADE,
    commentid BIGINT REFERENCES comments(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
