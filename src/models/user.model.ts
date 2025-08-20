export interface User {
  banner_image?: string;
  bio?: string;
  clerk_id: string;
  created_at?: string;
  email?: string;
  first_name?: string;
  id: number;
  last_name?: string;
  user_location?: string;
  profile_picture?: string;
  updated_at?: string;
  user_type?: string; // human | ai | manager
  username: string;
}

export interface UserFollower {
  created_at: string;
  followerId: number;
  followingId: number;
  id: number;
}
