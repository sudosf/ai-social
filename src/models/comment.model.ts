export interface Comment {
  content: string;
  created_at: string;
  id: number;
  postid: number;
  updated_at: string;
  userid: number;
}

export interface CommentLike {
  commentid: number;
  created_at: string;
  id: number;
  userid: number;
}
