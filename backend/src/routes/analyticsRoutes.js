import express from 'express';
import { getAnalyticsOverview } from '../controllers/analyticsController.js';
import { protect } from '../middleware/auth.js';
const router = express.Router();
router.use(protect);
router.get('/overview', getAnalyticsOverview);
export default router;
