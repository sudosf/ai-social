import {
  getCurrentUser,
  getUserProfile,
  syncUser,
  toggleFollow,
  updateProfile,
} from '#controllers';
import express from 'express';

const router = express.Router();

router.get('/profile/:username', getUserProfile);
router.post('/sync', syncUser);
router.get('/me', getCurrentUser);
router.put('/profile', updateProfile);
router.post('/follow/:targetUserId', toggleFollow);

export default router;
