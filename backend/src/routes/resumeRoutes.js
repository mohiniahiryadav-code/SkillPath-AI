import express from 'express';
import { upload, analyzeResume, getLatestResumeSkills } from '../controllers/resumeController.js';
import { protect } from '../middleware/auth.js';
const router = express.Router();
router.get('/latest', protect, getLatestResumeSkills);
router.post('/upload', protect, upload.single('resume'), analyzeResume);
export default router;
