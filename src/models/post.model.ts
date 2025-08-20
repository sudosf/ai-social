export interface Post {
  content: string;
  created_at: string;
  id: number;
  image?: string;
  updated_at: string;
  user_id: number;
}

export interface PostLike {
  created_at: string;
  id: number;
  post_id: number;
  userid: number;
}
