import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import StudentProfile from '../models/StudentProfile.js';
import JobRole from '../models/JobRole.js';
import Skill from '../models/Skill.js';
import RoleSkillRequirement from '../models/RoleSkillRequirement.js';
import LearningPath from '../models/LearningPath.js';
import StudyPlan from '../models/StudyPlan.js';
import StudyPlanTask from '../models/StudyPlanTask.js';
import Question from '../models/Question.js';
import AssessmentAttempt from '../models/AssessmentAttempt.js';
import studyPlannerRoutes from '../routes/studyPlannerRoutes.js';
import analysisRoutes from '../routes/analysisRoutes.js';
import learningRoutes from '../routes/learningRoutes.js';
import assessmentRoutes from '../routes/assessmentRoutes.js';
const app = express();
app.use(express.json());
app.use('/api/study-planner', studyPlannerRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/learning', learningRoutes);
app.use('/api/assessments', assessmentRoutes);
describe('Study Planner & End-to-End Learning Feedback Loop', () => {
    let mongoServer;
    let tokenUserA;
    let tokenUserB;
    let userIdA;
    let userIdB;
    let profileAId;
    let roleId;
    let skillHtmlId;
    let skillJsId;
    let skillReactId;
    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        await mongoose.connect(mongoServer.getUri());
        // 1. Create Users
        userIdA = new mongoose.Types.ObjectId();
        userIdB = new mongoose.Types.ObjectId();
        await User.create({
            _id: userIdA,
            email: 'studentA@test.com',
            passwordHash: 'hashed123',
            role: 'STUDENT',
            firstName: 'Student',
            lastName: 'Alpha'
        });
        await User.create({
            _id: userIdB,
            email: 'studentB@test.com',
            passwordHash: 'hashed123',
            role: 'STUDENT',
            firstName: 'Student',
            lastName: 'Beta'
        });
        const jwtSecret = process.env.JWT_SECRET || 'test_jwt_secret_key';
        tokenUserA = jwt.sign({ id: userIdA.toString(), role: 'STUDENT' }, jwtSecret);
        tokenUserB = jwt.sign({ id: userIdB.toString(), role: 'STUDENT' }, jwtSecret);
        // 2. Create Target Role
        const role = await JobRole.create({
            title: 'Full Stack Engineer',
            description: 'End-to-end web developer'
        });
        roleId = role._id;
        // 3. Create Skills with Prerequisite Chain: HTML -> JS -> React
        const htmlSkill = await Skill.create({
            name: 'HTML5',
            category: 'TECHNICAL',
            level: 'FOUNDATIONAL',
            domain: 'Frontend',
            prerequisites: []
        });
        skillHtmlId = htmlSkill._id;
        const jsSkill = await Skill.create({
            name: 'JavaScript',
            category: 'TECHNICAL',
            level: 'FOUNDATIONAL',
            domain: 'Frontend',
            prerequisites: [htmlSkill._id]
        });
        skillJsId = jsSkill._id;
        const reactSkill = await Skill.create({
            name: 'React',
            category: 'TECHNICAL',
            level: 'INTERMEDIATE',
            domain: 'Frontend',
            prerequisites: [jsSkill._id]
        });
        skillReactId = reactSkill._id;
        // 4. Create Role Skill Requirements
        await RoleSkillRequirement.create({
            roleId,
            skillId: skillHtmlId,
            importance: 'CRITICAL',
            minimumProficiency: 80
        });
        await RoleSkillRequirement.create({
            roleId,
            skillId: skillJsId,
            importance: 'CRITICAL',
            minimumProficiency: 85
        });
        await RoleSkillRequirement.create({
            roleId,
            skillId: skillReactId,
            importance: 'IMPORTANT',
            minimumProficiency: 75
        });
        // 5. Create Profile for User A
        const profileA = await StudentProfile.create({
            userId: userIdA,
            targetRole: roleId,
            careerReadinessScore: 40,
            skills: [
                {
                    skillId: skillHtmlId,
                    proficiency: 85,
                    confidenceScore: 90,
                    source: 'VERIFIED'
                },
                {
                    skillId: skillJsId,
                    proficiency: 45,
                    confidenceScore: 50,
                    source: 'SELF_DECLARED'
                }
            ],
            xp: 100,
            level: 1,
            learningStreak: 1
        });
        profileAId = profileA._id;
        // 6. Create Profile for User B (No target role)
        await StudentProfile.create({
            userId: userIdB,
            careerReadinessScore: 20,
            skills: []
        });
        // 7. Seed Questions for Assessments (EASY, MEDIUM, HARD for adaptive progression)
        await Question.create({
            skillId: skillJsId,
            questionText: 'What is the correct syntax for referring to an external script in HTML?',
            options: ['<script href="xxx.js">', '<script src="xxx.js">', '<script name="xxx.js">', '<script file="xxx.js">'],
            correctOptionIndex: 1,
            difficulty: 'EASY',
            explanation: 'Use the src attribute to point to external scripts'
        });
        await Question.create({
            skillId: skillJsId,
            questionText: 'What does Promise.all() do in JavaScript?',
            options: [
                'Executes promises sequentially',
                'Waits for all promises to resolve or any to reject',
                'Cancels all promises',
                'None of the above'
            ],
            correctOptionIndex: 1,
            difficulty: 'MEDIUM',
            explanation: 'Promise.all waits for all promises or rejects on first error'
        });
        await Question.create({
            skillId: skillJsId,
            questionText: 'How does the JavaScript V8 engine optimize hidden classes?',
            options: [
                'By dynamically rewriting bytecode at runtime',
                'By sharing transition trees across objects with identical property initialization order',
                'By compiling directly to assembly without AST',
                'By garbage collecting unused prototype chains'
            ],
            correctOptionIndex: 1,
            difficulty: 'HARD',
            explanation: 'V8 builds transition trees for hidden classes based on property addition order'
        });
    });
    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });
    it('1. Step 1: Calculate evidence-aware skill gaps for User A', async () => {
        const res = await request(app)
            .post('/api/analysis/skill-gap')
            .set('Authorization', `Bearer ${tokenUserA}`)
            .send({});
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.gaps.length).toBe(3);
        // HTML5: source=VERIFIED, effective=85 >= 80 -> DEMONSTRATED, gapSize=0
        const htmlGap = res.body.data.gaps.find((g) => g.skillName === 'HTML5');
        expect(htmlGap.evidenceStatus).toBe('DEMONSTRATED');
        expect(htmlGap.gapSize).toBe(0);
        // JS: source=SELF_DECLARED (weight 0.5), raw=45, effective=23 < 85 -> NEEDS_IMPROVEMENT
        const jsGap = res.body.data.gaps.find((g) => g.skillName === 'JavaScript');
        expect(jsGap.evidenceStatus).toBe('UNVERIFIED');
        expect(jsGap.priority).toBe('HIGH');
        expect(jsGap.gapSize).toBeGreaterThan(0);
        // React: Not in profile -> NOT_FOUND, gapSize=75
        const reactGap = res.body.data.gaps.find((g) => g.skillName === 'React');
        expect(reactGap.evidenceStatus).toBe('NOT_FOUND');
        expect(reactGap.gapSize).toBe(75);
    });
    it('2. Step 2: Generate learning roadmap from skill gaps', async () => {
        const res = await request(app)
            .post('/api/learning/generate')
            .set('Authorization', `Bearer ${tokenUserA}`)
            .send({});
        expect(res.status).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.data.items.length).toBeGreaterThan(0);
        // Topological check: JavaScript modules must come before React modules because React requires JS
        const jsIndex = res.body.data.items.findIndex((i) => i.skillName === 'JavaScript');
        const reactIndex = res.body.data.items.findIndex((i) => i.skillName === 'React');
        expect(jsIndex).toBeLessThan(reactIndex);
    });
    it('3. Step 3: Generate Study Plan respecting daily study limit and study days', async () => {
        const res = await request(app)
            .post('/api/study-planner/generate')
            .set('Authorization', `Bearer ${tokenUserA}`)
            .send({
            studyDaysPerWeek: [1, 2, 3, 4, 5], // Monday through Friday
            minutesPerDay: 60,
            horizonWeeks: 2
        });
        expect(res.status).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.data.plan).toBeDefined();
        expect(res.body.data.plan.version).toBe(1);
        expect(res.body.data.plan.targetRoleName).toBe('Full Stack Engineer');
        const tasks = res.body.data.tasks;
        expect(tasks.length).toBeGreaterThan(0);
        // Verify task types generated
        const taskTypes = tasks.map((t) => t.taskType);
        expect(taskTypes).toContain('LEARN');
        expect(taskTypes).toContain('REVISE');
        expect(taskTypes).toContain('ASSESS');
        expect(taskTypes).toContain('INTERVIEW_PRACTICE');
        // Verify day minutes limit: no day has scheduled minutes > 60
        const dayMap = new Map();
        tasks.forEach((t) => {
            const day = new Date(t.scheduledDate).toISOString().split('T')[0];
            dayMap.set(day, (dayMap.get(day) || 0) + t.plannedMinutes);
        });
        dayMap.forEach((totalMinutes) => {
            expect(totalMinutes).toBeLessThanOrEqual(60);
        });
        // Prerequisite ordering: JavaScript LEARN task should be scheduled on or before React LEARN task
        const jsLearn = tasks.find((t) => t.skillName === 'JavaScript' && t.taskType === 'LEARN');
        const reactLearn = tasks.find((t) => t.skillName === 'React' && t.taskType === 'LEARN');
        if (jsLearn && reactLearn) {
            expect(new Date(jsLearn.scheduledDate).getTime()).toBeLessThanOrEqual(new Date(reactLearn.scheduledDate).getTime());
        }
    });
    it('4. Step 4: Verify ownership isolation — User B cannot view User A study plan', async () => {
        const userAPlan = await StudyPlan.findOne({ userId: userIdA, status: 'ACTIVE' });
        expect(userAPlan).toBeDefined();
        const res = await request(app)
            .get(`/api/study-planner/${userAPlan._id}`)
            .set('Authorization', `Bearer ${tokenUserB}`);
        expect(res.status).toBe(404);
    });
    it('5. Step 5: Complete a study planner task and verify bidirectional progress & XP award', async () => {
        const userAPlan = await StudyPlan.findOne({ userId: userIdA, status: 'ACTIVE' });
        const jsTask = await StudyPlanTask.findOne({
            planId: userAPlan._id,
            taskType: 'LEARN',
            skillName: 'JavaScript'
        });
        expect(jsTask).toBeDefined();
        const initialProfile = await StudentProfile.findOne({ userId: userIdA });
        const initialXP = initialProfile?.xp || 0;
        const res = await request(app)
            .patch(`/api/study-planner/tasks/${jsTask._id}`)
            .set('Authorization', `Bearer ${tokenUserA}`)
            .send({ status: 'COMPLETED' });
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.status).toBe('COMPLETED');
        expect(res.body.data.completedAt).toBeDefined();
        // Verify XP was awarded (+25 XP)
        const updatedProfile = await StudentProfile.findOne({ userId: userIdA });
        expect(updatedProfile?.xp).toBe(initialXP + 25);
        // Verify plan completedTasksCount incremented
        const updatedPlan = await StudyPlan.findById(userAPlan._id);
        expect(updatedPlan?.completedTasksCount).toBe(1);
        // If task was linked to learning path item, verify roadmap item completed
        if (jsTask?.learningPathItemRef) {
            const activePath = await LearningPath.findOne({ studentId: profileAId, status: 'ACTIVE' });
            const pathItem = activePath?.items.find((i) => i._id.toString() === jsTask.learningPathItemRef?.toString());
            expect(pathItem?.status).toBe('COMPLETED');
        }
    });
    it('6. Step 6: Attempt Assessment, verify skill evidence update, and auto-complete ASSESS task', async () => {
        // Start assessment for JavaScript
        const startRes = await request(app)
            .post('/api/assessments/start')
            .set('Authorization', `Bearer ${tokenUserA}`)
            .send({ skillId: skillJsId });
        expect(startRes.status).toBe(201);
        const attemptId = startRes.body.data.attemptId;
        const questionId = startRes.body.data.question.id;
        // Submit answer to advance assessment (5 questions to complete)
        for (let i = 0; i < 5; i++) {
            const currentAttempt = await AssessmentAttempt.findById(attemptId);
            if (currentAttempt?.isCompleted)
                break;
            const q = await Question.findOne({ skillId: skillJsId });
            await request(app)
                .post(`/api/assessments/${attemptId}/submit`)
                .set('Authorization', `Bearer ${tokenUserA}`)
                .send({
                questionId: q._id,
                selectedOptionIndex: 1, // correct option
                timeTakenSeconds: 12
            });
        }
        // Verify student profile skill now has source: 'ASSESSMENT' and updated proficiency
        const verifiedProfile = await StudentProfile.findOne({ userId: userIdA });
        const updatedJsSkill = verifiedProfile?.skills.find((s) => s.skillId.toString() === skillJsId.toString());
        expect(updatedJsSkill?.source).toBe('ASSESSMENT');
        expect(updatedJsSkill?.lastAssessedAt).toBeDefined();
        // Verify corresponding ASSESS task in study plan was auto-completed
        const assessTask = await StudyPlanTask.findOne({
            userId: userIdA,
            skillId: skillJsId,
            taskType: 'ASSESS'
        });
        expect(assessTask?.status).toBe('COMPLETED');
    });
    it('7. Step 7: Regenerate Study Plan and verify completed tasks are preserved without duplicates', async () => {
        const initialCompleted = await StudyPlanTask.countDocuments({
            userId: userIdA,
            status: 'COMPLETED'
        });
        expect(initialCompleted).toBeGreaterThan(0);
        const regenRes = await request(app)
            .post('/api/study-planner/regenerate')
            .set('Authorization', `Bearer ${tokenUserA}`)
            .send({
            preferences: {
                studyDaysPerWeek: [1, 2, 3, 4, 5],
                minutesPerDay: 75,
                horizonWeeks: 2
            }
        });
        expect(regenRes.status).toBe(201);
        expect(regenRes.body.success).toBe(true);
        const newPlan = regenRes.body.data.plan;
        expect(newPlan.version).toBe(2);
        expect(newPlan.status).toBe('ACTIVE');
        // Completed tasks count must be preserved!
        expect(newPlan.completedTasksCount).toBeGreaterThanOrEqual(initialCompleted);
        // Old plan should now be ARCHIVED
        const oldPlans = await StudyPlan.find({ userId: userIdA, status: 'ARCHIVED' });
        expect(oldPlans.length).toBeGreaterThan(0);
    });
});
