import {
  createPost,
  deletePost,
  getPost,
  getPosts,
  getUserPosts,
  toggleLikePost,
} from '#controllers';
import upload from '#middleware/upload.middleware.js';
import express from 'express';


const router = express.Router();

// public routes
router.get('/', getPosts);
router.get('/:postId', getPost);
router.get('/user/:username', getUserPosts);
router.post('/', upload.single('image'), createPost);
router.post('/:postId/like', toggleLikePost);
router.delete('/:postId', deletePost);

export default router;
