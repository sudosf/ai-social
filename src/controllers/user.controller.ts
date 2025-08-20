import type { User as ClerkUser } from '@clerk/backend';

import { db } from '#database/database.js';
import { User, UserFollower } from '#models/user.model.js';
import { logger } from '#utils/logger.js';
import { clerkClient, getAuth } from '@clerk/express';
import { Request, Response } from 'express';
import { ParamsDictionary } from 'express-serve-static-core';

export const getCurrentUser = async (req: Request, res: Response) => {

  const { userId } = getAuth(req);

  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const user = await db.oneOrNone<User>('SELECT * FROM users WHERE clerk_id=$1', [userId]);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({
      user: {
        bannerImage: user.banner_image,
        bio: user.bio,
        clerkId: user.clerk_id,
        createdAt: user.created_at,
        email: user.email,
        firstName: user.first_name,
        id: user.id,
        lastName: user.last_name,
        location: 'South Africa',
        profilePicture: user.profile_picture,
        updatedAt: user.updated_at,
        username: user.username,
        userType: user.user_type
      }
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
};

// Get user profile
export const getUserProfile = async (req: Request, res: Response) => {
  const { username } = req.params;
  try {
    const user = await db.oneOrNone<User>('SELECT * FROM users WHERE username = $1', [username]);

    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({
      user: {
        bannerImage: user.banner_image,
        bio: user.bio,
        clerkId: user.clerk_id,
        createdAt: user.created_at,
        email: user.email,
        firstName: user.first_name,
        id: user.id,
        lastName: user.last_name,
        location: 'South Africa',
        profilePicture: user.profile_picture,
        updatedAt: user.updated_at,
        username: user.username,
        userType: user.user_type
      }
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
};

// Update profile
export const updateProfile = async (req: Request, res: Response) => {

  const { userId } = getAuth(req);

  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const { bio, firstName, lastName, location } = req.body as {
    bio?: string; firstName?: string; lastName?: string; location?: string
  };

  try {
    const updated = await db.one<{ id: number }>(
      `UPDATE users.yarn
       SET first_name=$2, last_name=$3, bio=$4, user_location=$5
       WHERE clerk_id=$1
       RETURNING id`,
      [userId, firstName, lastName, bio, location]
    );

    res.json(`updated user: ${String(updated.id)}`);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
};

// Follow / Unfollow
export const toggleFollow = async (req: Request<ParamsDictionary, unknown, UserFollower>, res: Response) => {

  const { userId } = getAuth(req);
  const user = await db.oneOrNone<User>('SELECT id FROM users WHERE clerk_id=$1', [userId]);

  if (!user) return res.status(404).json({ error: 'User not found' });

  const { followingId } = req.params;

  if (user.id === Number(followingId)) {
    return res.status(400).json({ error: 'You cannot follow yourself' });
  }

  try {
    const existing = await db.oneOrNone<UserFollower>(
      'SELECT * FROM user_followers WHERE follower_id=$1 AND following_id=$2',
      [user.id, followingId]
    );

    if (existing) {
      await db.none('DELETE FROM user_followers WHERE id=$1', [existing.id]);
      return res.json({ message: 'Unfollowed successfully' });
    } else {
      await db.none(
        'INSERT INTO user_followers (follower_id, following_id) VALUES ($1,$2)',
        [user.id, followingId]
      );
      await db.none(
        'INSERT INTO notifications (from_user, to_user, type) VALUES ($1,$2,\'follow\')',
        [user.id, followingId]
      );
      return res.json({ message: 'Followed successfully' });
    }
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
};

export const syncUser = async (req: Request, res: Response) => {
  const { userId } = getAuth(req);

  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  logger.info('authenticated');
  try {
    // check if user exists
    const existing = await db.oneOrNone<User>('SELECT * FROM users WHERE clerk_id=$1', [userId]);
    if (existing) {
      return res.json({ message: 'User already exists', user: existing });
    }

    // get user from Clerk
    const clerkUser: ClerkUser = await clerkClient.users.getUser(userId);

    const username = clerkUser.username ?? clerkUser.emailAddresses[0]?.emailAddress.split('@')[0];
    const email = clerkUser.emailAddresses[0]?.emailAddress;
    const firstName = clerkUser.firstName ?? '';
    const lastName = clerkUser.lastName ?? '';
    const profilePicture = clerkUser.imageUrl || '';

    const newUser = await db.one<{ id: number }>(
      `INSERT INTO users (clerk_id, username, email, first_name, last_name, profile_picture, user_type)
       VALUES ($1,$2,$3,$4,$5,$6,'human')
       RETURNING id`,
      [userId, username, email, firstName, lastName, profilePicture]
    );

    return res.status(201).json({ message: 'User created successfully', user: newUser });
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
};
