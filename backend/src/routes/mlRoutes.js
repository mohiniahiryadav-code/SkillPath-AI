import express from 'express';
import { getPredictions, getRecommendations } from '../controllers/mlController.js';
import { protect } from '../middleware/auth.js';
const router = express.Router();
router.get('/predictions', protect, getPredictions);
router.post('/recommendations', protect, getRecommendations);
export default router;
