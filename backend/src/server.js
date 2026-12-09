import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import { errorHandler } from './middleware/error.js';
import authRoutes from './routes/authRoutes.js';
import careerRoutes from './routes/careerRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import analysisRoutes from './routes/analysisRoutes.js';
import mlRoutes from './routes/mlRoutes.js';
import learningRoutes from './routes/learningRoutes.js';
import assessmentRoutes from './routes/assessmentRoutes.js';
import resumeRoutes from './routes/resumeRoutes.js';
import mentorshipRoutes from './routes/mentorshipRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import interviewRoutes from './routes/interviewRoutes.js';
import proctoringRoutes from './routes/proctoringRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import mentorRoutes from './routes/mentorRoutes.js';
import studyPlannerRoutes from './routes/studyPlannerRoutes.js';
dotenv.config();
// Connect to database
connectDB();
const app = express();
// Middleware
app.use(express.json());
app.use(cors());
app.use(helmet());
app.use(morgan('dev'));
// Routes
app.use('/api/auth', authRoutes);
app.use('/api/career', careerRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/ml', mlRoutes);
app.use('/api/learning', learningRoutes);
app.use('/api/assessments', assessmentRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/mentorship', mentorshipRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/interview', interviewRoutes);
app.use('/api/proctoring', proctoringRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/mentor', mentorRoutes);
app.use('/api/study-planner', studyPlannerRoutes);
// Health check
app.get('/', (req, res) => {
    res.status(200).json({ success: true, message: 'SkillPath AI API is running', health: '/health' });
});
app.get('/health', (req, res) => {
    res.status(200).json({ success: true, message: 'Server is running' });
});
// Error handling middleware
app.use(errorHandler);
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
