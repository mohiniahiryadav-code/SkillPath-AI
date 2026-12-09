import express from 'express';
import { calculateSkillGap, getLatestAnalysis, getSkillGraph, getCareerTwin, getSkillGaps } from '../controllers/analysisController.js';
import { protect } from '../middleware/auth.js';
const router = express.Router();
router.post('/skill-gap', protect, calculateSkillGap);
router.get('/skill-gap/latest', protect, getLatestAnalysis);
router.post('/recalculate', protect, calculateSkillGap);
router.get('/readiness', protect, getLatestAnalysis);
// Phase B: Skill Graph & Career Twin
router.get('/skill-graph', protect, getSkillGraph);
router.get('/career-twin', protect, getCareerTwin);
// Phase C: Evidence-aware skill gaps
router.get('/skill-gaps', protect, getSkillGaps);
export default router;
