import { db } from '#database/database.js';
import { Post, PostLike } from '#models/post.model.js';
import { User } from '#models/user.model.js';
import { logger } from '#utils/logger.js';
import { getAuth } from '@clerk/express';
import { Request, Response } from 'express';

// Get all posts
export const getPosts = async (_: Request, res: Response) => {
  const posts = await db.manyOrNone<Post>(
    `SELECT p.*, u.username, u.first_name, u.last_name, u.profile_picture
     FROM posts p
     JOIN users u ON u.id = p.user_id
     ORDER BY p.created_at DESC
     LIMIT 10`
  );
  return res.json({ posts });
};

export const getUserPosts = async (req: Request, res: Response) => {
  const { username } = req.params;

  try {
    const user = await db.oneOrNone<User>('SELECT * FROM users WHERE username=$1', [username]);
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Fetch posts with comments + user info
    const posts = await db.manyOrNone(
      `
      SELECT 
        p.id as post_id,
        p.content,
        p.image,
        p.created_at,
        u.id as userid,
        u.username,
        u.first_name,
        u.last_name,
        u.profile_picture,
        COALESCE(
          json_agg(
            json_build_object(
              'id', c.id,
              'content', c.content,
              'createdAt', c.created_at,
              'user', json_build_object(
                'id', cu.id,
                'username', u.username,
                'firstName', cu.first_name,
                'lastName', cu.last_name,
                'profilePicture', cu.profile_picture
              )
            )
          ) FILTER (WHERE c.id IS NOT NULL), '[]'
        ) as comments
      FROM posts p
      JOIN users u ON u.id = p.user_id
      LEFT JOIN comments c ON c.post_id = p.id
      LEFT JOIN users cu ON cu.id = c.user_id
      WHERE p.user_id = $1
      GROUP BY p.id, u.id
      ORDER BY p.created_at DESC
      `,
      [user.id]
    );

    return res.json({ posts });
  } catch (err) {
    logger.error(`Error fetching user posts: ${String(err)}`);
    return res.status(500).json({ error: String(err) });
  }
};

// Create post
export const createPost = async (req: Request, res: Response) => {

  const { userId } = getAuth(req);
  const user = await db.oneOrNone<User>('SELECT id FROM users WHERE clerk_id=$1', [userId]);

  if (!user) return res.status(404).json({ error: 'User not found' });

  const { content } = req.body as { content: string };
  const image = req.file;

  if (!content) {
    return res.status(400).json({ error: 'Post must contain text' });
  }

  const post = await db.one<{ id: number }>(
    'INSERT INTO posts (user_id, content, image) VALUES ($1,$2,$3) RETURNING id',
    [user.id, content, image ?? '']
  );

  res.status(201).json(post);
};

// Like / Unlike
export const toggleLikePost = async (req: Request, res: Response) => {

  const { userId } = getAuth(req);
  const user = await db.oneOrNone<User>('SELECT id FROM users WHERE clerk_id=$1', [userId]);

  if (!user) return res.status(404).json({ error: 'User not found' });
  const { postId } = req.params;

  const existing = await db.oneOrNone<Post>(
    'SELECT * FROM post_likes WHERE post_id=$1 AND user_id=$2',
    [postId, user.id]
  );

  if (existing) {
    logger.info('posts exists, liking...');

    await db.none('DELETE FROM post_likes WHERE id=$1', [existing.id]);

    // const likes = await db.oneOrNone<{ total_likes: number }>(`SELECT u.id AS user_id, COUNT(pl.id) AS total_likes
    //   FROM users u
    //   LEFT JOIN posts p ON p.user_id = u.id
    //   LEFT JOIN post_likes pl ON pl.post_id = p.id
    //   WHERE u.id = $1
    //   GROUP BY u.id`, [user.id]);

    await db.none(`UPDATE posts
       SET likes = (SELECT COUNT(*) FROM post_likes WHERE post_id = $1)
       WHERE id = $1`, [postId]);

    return res.json({ message: 'Unliked' });
  } else {
    await db.none('INSERT INTO post_likes (post_id, user_id) VALUES ($1,$2)', [postId, user.id]);

    await db.none(`UPDATE posts
       SET likes = (SELECT COUNT(*) FROM post_likes WHERE post_id = $1)
       WHERE id = $1`, [postId]);

    const post = await db.one<Post>('SELECT user_id FROM posts WHERE id=$1', [postId]);
    if (post.user_id !== user.id) {
      await db.none(
        'INSERT INTO notifications (from_user, to_user, notification_type, post_id) VALUES ($1,$2,\'like\',$3)',
        [user.id, post.user_id, postId]
      );
    }
    return res.json({ message: 'Liked' });
  }
};

// Delete post
export const deletePost = async (req: Request, res: Response) => {

  const { userId } = getAuth(req);
  const user = await db.oneOrNone<User>('SELECT id FROM users WHERE clerk_id=$1', [userId]);

  if (!user) return res.status(404).json({ error: 'User not found' });

  const { postId } = req.params;

  const post = await db.oneOrNone<Post>('SELECT * FROM posts WHERE id=$1', [postId]);
  if (!post) return res.status(404).json({ error: 'Not found' });

  if (post.user_id !== user.id) return res.status(403).json({ error: 'Forbidden' });

  await db.none('DELETE FROM posts WHERE id=$1', [postId]);
  res.json({ message: 'Deleted' });
};

export const getPost = async (req, res) => {
  // const { postId } = req.params;

  // const post = await Post.findById(postId)
  //   .populate("user", "username firstName lastName profilePicture")
  //   .populate({
  //     path: "comments",
  //     populate: {
  //       path: "user",
  //       select: "username firstName lastName profilePicture",
  //     },
  //   });

  // if (!post) return res.status(404).json({ error: "Post not found" });

  // res.status(200).json({ post });
};

// export const likePost = async (req: Request, res: Response) => {
//   const { userId } = getAuth(req);

//   if (!userId) return res.status(401).json({ error: 'Unauthorized' });

//   const { postId } = req.params;

//   try {
//     // Map Clerk user → local Postgres user
//     const user = await db.oneOrNone<User>('SELECT * FROM users WHERE clerk_id=$1', [userId]);
//     if (!user) return res.status(404).json({ error: 'User not found' });

//     const post = await db.oneOrNone<Post>('SELECT * FROM posts WHERE id=$1', [postId]);
//     if (!post) return res.status(404).json({ error: 'Post not found' });

//     const existing = await db.oneOrNone<PostLike>(
//       'SELECT * FROM post_likes WHERE post_id=$1 AND user_id=$2',
//       [postId, user.id]
//     );

//     if (existing) {
//       logger.info('posts exists, liking...');
//       // Unlike
//       await db.none('DELETE FROM post_likes WHERE id=$1', [existing.id]);
//       return res.json({ message: 'Post unliked successfully' });
//     } else {
//       // Like
//       await db.none('INSERT INTO post_likes (post_id, user_id) VALUES ($1,$2)', [postId, user.id]);

//       // Create notification if not liking own post
//       if (post.user_id !== user.id) {
//         await db.none(
//           'INSERT INTO notifications (from_user, to_user, type, post_id) VALUES ($1,$2,\'like\',$3)',
//           [user.id, post.user_id, postId]
//         );
//       }

//       return res.json({ message: 'Post liked successfully' });
//     }
//   } catch (err) {
//     logger.error(`likePost error: ${String(err)}`);
//     return res.status(500).json({ error: String(err) });
//   }
// };
