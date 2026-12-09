import mongoose from 'mongoose';
import StudyPlan from '../models/StudyPlan.js';
import StudyPlanTask from '../models/StudyPlanTask.js';
import StudentProfile from '../models/StudentProfile.js';
import LearningPath from '../models/LearningPath.js';
import { generateStudyPlan, getCalendarTasks } from '../services/studyPlannerService.js';
import { ErrorResponse } from '../utils/errorResponse.js';
export const generatePlan = async (req, res, next) => {
    try {
        const userId = new mongoose.Types.ObjectId(req.user.id);
        const { studyDaysPerWeek = [1, 2, 3, 4, 5], // Mon-Fri default
        minutesPerDay = 60, horizonWeeks = 4, targetDate } = req.body;
        if (!Array.isArray(studyDaysPerWeek) || studyDaysPerWeek.length === 0) {
            return next(new ErrorResponse('studyDaysPerWeek must be a non-empty array of day numbers (0-6)', 400));
        }
        if (minutesPerDay < 15 || minutesPerDay > 480) {
            return next(new ErrorResponse('minutesPerDay must be between 15 and 480', 400));
        }
        if (horizonWeeks < 1 || horizonWeeks > 12) {
            return next(new ErrorResponse('horizonWeeks must be between 1 and 12', 400));
        }
        const result = await generateStudyPlan(userId, {
            studyDaysPerWeek,
            minutesPerDay,
            horizonWeeks,
            targetDate: targetDate ? new Date(targetDate) : undefined
        });
        res.status(201).json({ success: true, data: result });
    }
    catch (error) {
        if (error.message) {
            return next(new ErrorResponse(error.message, 400));
        }
        next(error);
    }
};
export const getCurrentPlan = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const plan = await StudyPlan.findOne({ userId, status: 'ACTIVE' }).sort({ createdAt: -1 });
        if (!plan) {
            return res.status(200).json({ success: true, data: null });
        }
        // Get stats
        const totalTasks = await StudyPlanTask.countDocuments({ planId: plan._id });
        const completedTasks = await StudyPlanTask.countDocuments({ planId: plan._id, status: 'COMPLETED' });
        const upcomingTasks = await StudyPlanTask.find({
            planId: plan._id,
            status: 'PLANNED',
            scheduledDate: { $gte: new Date() }
        }).sort({ scheduledDate: 1 }).limit(5);
        res.status(200).json({
            success: true,
            data: { plan, totalTasks, completedTasks, upcomingTasks }
        });
    }
    catch (error) {
        next(error);
    }
};
export const getCalendar = async (req, res, next) => {
    try {
        const userId = new mongoose.Types.ObjectId(req.user.id);
        const { startDate, endDate } = req.query;
        const start = startDate ? new Date(startDate) : new Date();
        const end = endDate ? new Date(endDate) : new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
        const result = await getCalendarTasks(userId, start, end);
        res.status(200).json({ success: true, data: result });
    }
    catch (error) {
        next(error);
    }
};
export const updateTask = async (req, res, next) => {
    try {
        const { taskId } = req.params;
        const { status } = req.body;
        const userId = req.user.id;
        const VALID_STATUSES = ['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED', 'RESCHEDULED'];
        if (!VALID_STATUSES.includes(status)) {
            return next(new ErrorResponse(`Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`, 400));
        }
        const task = await StudyPlanTask.findOne({ _id: taskId, userId });
        if (!task) {
            return next(new ErrorResponse('Task not found or access denied', 404));
        }
        task.status = status;
        if (status === 'COMPLETED')
            task.completedAt = new Date();
        if (status === 'SKIPPED')
            task.skippedAt = new Date();
        await task.save();
        // Update plan completedTasksCount and synchronize profile/roadmap
        if (status === 'COMPLETED') {
            await StudyPlan.updateOne({ _id: task.planId }, { $inc: { completedTasksCount: 1 } });
            // Award XP to student profile
            const profile = await StudentProfile.findOne({ userId });
            if (profile) {
                profile.xp = (profile.xp || 0) + 25;
                profile.level = Math.max(1, Math.floor(profile.xp / 500) + 1);
                profile.lastActivityDate = new Date();
                await profile.save();
                // If task is linked to a learning path item, mark it complete in LearningPath
                if (task.learningPathItemRef) {
                    await LearningPath.updateOne({ studentId: profile._id, 'items._id': task.learningPathItemRef }, { $set: { 'items.$.status': 'COMPLETED' } });
                }
            }
        }
        res.status(200).json({ success: true, data: task });
    }
    catch (error) {
        next(error);
    }
};
export const getPlanById = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { planId } = req.params;
        const planIdStr = Array.isArray(planId) ? planId[0] : planId;
        if (!planIdStr || !mongoose.Types.ObjectId.isValid(planIdStr)) {
            return next(new ErrorResponse('Invalid plan ID format', 400));
        }
        const plan = await StudyPlan.findOne({ _id: planIdStr, userId });
        if (!plan) {
            return next(new ErrorResponse('Study plan not found or access denied', 404));
        }
        const tasks = await StudyPlanTask.find({ planId: plan._id, userId }).sort({ scheduledDate: 1 });
        res.status(200).json({ success: true, data: { plan, tasks } });
    }
    catch (error) {
        next(error);
    }
};
export const regeneratePlan = async (req, res, next) => {
    try {
        const userId = new mongoose.Types.ObjectId(req.user.id);
        const existingPlan = await StudyPlan.findOne({ userId, status: 'ACTIVE' });
        const preferences = req.body.preferences || existingPlan?.preferences || {
            studyDaysPerWeek: [1, 2, 3, 4, 5],
            minutesPerDay: 60,
            horizonWeeks: 4
        };
        const result = await generateStudyPlan(userId, preferences);
        res.status(201).json({ success: true, data: result });
    }
    catch (error) {
        if (error.message)
            return next(new ErrorResponse(error.message, 400));
        next(error);
    }
};
export const updatePreferences = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { studyDaysPerWeek, minutesPerDay, horizonWeeks, targetDate } = req.body;
        const plan = await StudyPlan.findOne({ userId, status: 'ACTIVE' });
        if (!plan) {
            return next(new ErrorResponse('No active plan found', 404));
        }
        if (studyDaysPerWeek)
            plan.preferences.studyDaysPerWeek = studyDaysPerWeek;
        if (minutesPerDay)
            plan.preferences.minutesPerDay = minutesPerDay;
        if (horizonWeeks)
            plan.preferences.horizonWeeks = horizonWeeks;
        if (targetDate)
            plan.preferences.targetDate = new Date(targetDate);
        await plan.save();
        res.status(200).json({ success: true, data: plan });
    }
    catch (error) {
        next(error);
    }
};
