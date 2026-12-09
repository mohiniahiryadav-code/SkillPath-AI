import express from 'express';
import { getUniversityStats } from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';
const router = express.Router();
router.use(protect);
router.use(authorize('ADMIN'));
router.get('/stats', getUniversityStats);
export default router;
