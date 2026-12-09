import express from 'express';
import { upload, analyzeResume } from '../controllers/resumeController.js';
import { protect } from '../middleware/auth.js';
const router = express.Router();
router.post('/upload', protect, upload.single('resume'), analyzeResume);
export default router;
