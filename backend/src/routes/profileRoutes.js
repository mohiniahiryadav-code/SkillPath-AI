import express from 'express';
import { getProfile, getAllSkills, addSkill } from '../controllers/profileController.js';
import { protect } from '../middleware/auth.js';
const router = express.Router();
router.get('/', protect, getProfile);
router.get('/skills', protect, getAllSkills);
router.post('/skills', protect, addSkill);
export default router;
