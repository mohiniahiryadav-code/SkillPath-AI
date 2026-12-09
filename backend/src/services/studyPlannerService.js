import SkillGapAnalysis from '../models/SkillGapAnalysis.js';
import LearningPath from '../models/LearningPath.js';
import StudyPlan from '../models/StudyPlan.js';
import StudyPlanTask from '../models/StudyPlanTask.js';
import StudentProfile from '../models/StudentProfile.js';
import Skill from '../models/Skill.js';
export const generateStudyPlan = async (userId, preferences) => {
    // 1. Get student profile
    const profile = await StudentProfile.findOne({ userId }).populate('targetRole targetCompany');
    if (!profile || !profile.targetRole) {
        throw new Error('No target role set. Please select a target career first.');
    }
    const roleDoc = profile.targetRole;
    const companyDoc = profile.targetCompany;
    // 2. Get latest skill gap analysis
    const latestAnalysis = await SkillGapAnalysis.findOne({ studentId: profile._id }).sort({ createdAt: -1 });
    if (!latestAnalysis || !latestAnalysis.gaps || latestAnalysis.gaps.length === 0) {
        throw new Error('No skill gap analysis found. Please run skill gap analysis first.');
    }
    // 3. Get active learning path (for resource URLs & module references)
    const learningPath = await LearningPath.findOne({ studentId: profile._id, status: 'ACTIVE' }).sort({ createdAt: -1 });
    // 4. Retrieve previously completed tasks to preserve completion history and avoid duplicate work
    const existingActivePlan = await StudyPlan.findOne({ userId, status: 'ACTIVE' });
    let previouslyCompletedTasks = [];
    if (existingActivePlan) {
        previouslyCompletedTasks = await StudyPlanTask.find({
            planId: existingActivePlan._id,
            status: 'COMPLETED'
        });
    }
    const completedSkillLearnSet = new Set(previouslyCompletedTasks
        .filter(t => t.taskType === 'LEARN')
        .map(t => t.skillId.toString()));
    // 5. Query master Skill documents to check prerequisites for topological scheduling
    const rawSkillIds = latestAnalysis.gaps.map(g => g.skillId).filter(Boolean);
    const skillDocs = await Skill.find({ _id: { $in: rawSkillIds } });
    const skillMap = new Map();
    skillDocs.forEach(s => skillMap.set(s._id.toString(), s));
    // 6. Sort gaps topologically:
    // - Prerequisite foundational skills come first
    // - High priority gaps over Medium/Low
    // - Measured gaps with larger deficit
    const sortedGaps = [...latestAnalysis.gaps].sort((a, b) => {
        const docA = a.skillId ? skillMap.get(a.skillId.toString()) : null;
        const docB = b.skillId ? skillMap.get(b.skillId.toString()) : null;
        if (docB?.prerequisites?.some((pId) => a.skillId && pId.toString() === a.skillId.toString())) {
            return -1; // a must come before b
        }
        if (docA?.prerequisites?.some((pId) => b.skillId && pId.toString() === b.skillId.toString())) {
            return 1; // b must come before a
        }
        const pOrder = { HIGH: 0, MEDIUM: 1, LOW: 2 };
        const pA = pOrder[a.priority || 'MEDIUM'] ?? 1;
        const pB = pOrder[b.priority || 'MEDIUM'] ?? 1;
        if (pA !== pB)
            return pA - pB;
        return (b.gapSize || 0) - (a.gapSize || 0);
    });
    // 7. Build task queue from prioritized gaps
    const taskQueue = [];
    for (const gap of sortedGaps) {
        if (!gap.skillId)
            continue;
        const skillIdStr = gap.skillId.toString();
        // Find matching learning path item if available
        const pathItem = learningPath?.items.find(i => i.skillId && i.skillId.toString() === skillIdStr && i.status !== 'COMPLETED');
        const alreadyLearned = completedSkillLearnSet.has(skillIdStr);
        if (gap.gapSize > 0) {
            // 1. LEARN Task (only if not already completed in active plan)
            if (!alreadyLearned) {
                const plannedMinutes = Math.min(preferences.minutesPerDay, Math.max(30, Math.round(((gap.estimatedHoursToClose || 4) * 60) / 3)));
                const resourceNote = pathItem?.url
                    ? ''
                    : ' (Self-directed practice: no standard course module in active roadmap)';
                taskQueue.push({
                    skillId: gap.skillId,
                    skillName: gap.skillName,
                    taskType: 'LEARN',
                    title: pathItem ? pathItem.title : `Study: ${gap.skillName}`,
                    description: (gap.recommendation || `Improve ${gap.skillName} to target proficiency ${gap.requiredProficiency}%`) + resourceNote,
                    plannedMinutes,
                    priority: gap.priority || 'MEDIUM',
                    rationale: `Deficit: ${gap.gapSize} pts vs required ${gap.requiredProficiency}%. ${gap.classification} importance for ${roleDoc.title}.`,
                    resourceUrl: pathItem?.url,
                    learningPathItemRef: pathItem?._id
                });
            }
            // 2. REVISE Task for high priority gaps or previously completed lessons
            if (gap.priority === 'HIGH' || alreadyLearned) {
                taskQueue.push({
                    skillId: gap.skillId,
                    skillName: gap.skillName,
                    taskType: 'REVISE',
                    title: `Revision: ${gap.skillName} Core Drills`,
                    description: `Consolidate ${gap.skillName} patterns, edge cases, and best practices through hands-on drills.`,
                    plannedMinutes: Math.min(45, Math.max(20, Math.round(preferences.minutesPerDay * 0.4))),
                    priority: gap.priority || 'MEDIUM',
                    rationale: `Reinforce retention and practical application for ${gap.skillName}.`,
                    resourceUrl: pathItem?.url
                });
            }
            // 3. ASSESS Task to verify retention after study
            taskQueue.push({
                skillId: gap.skillId,
                skillName: gap.skillName,
                taskType: 'ASSESS',
                title: `Adaptive Quiz: ${gap.skillName}`,
                description: `Benchmark your verified proficiency in ${gap.skillName} with a timed adaptive quiz.`,
                plannedMinutes: 20,
                priority: gap.priority || 'MEDIUM',
                rationale: `Provide verifiable assessment evidence to close the ${gap.skillName} gap.`
            });
        }
        else {
            // Demonstrated skill: Add maintenance revision for critical role requirements
            if (gap.importance === 'CRITICAL' || gap.importance === 'IMPORTANT') {
                taskQueue.push({
                    skillId: gap.skillId,
                    skillName: gap.skillName,
                    taskType: 'REVISE',
                    title: `Maintain: ${gap.skillName}`,
                    description: `Keep your ${gap.skillName} mastery sharp through targeted architectural review.`,
                    plannedMinutes: 25,
                    priority: 'LOW',
                    rationale: `${gap.skillName} is already demonstrated; periodic review preserves high cognitive retention.`
                });
            }
        }
    }
    // 4. Add INTERVIEW_PRACTICE milestone for comprehensive preparation
    taskQueue.push({
        skillId: roleDoc._id,
        skillName: roleDoc.title || 'Technical Role Interview',
        taskType: 'INTERVIEW_PRACTICE',
        title: `Mock Interview: ${roleDoc.title}`,
        description: `Conduct a full technical mock interview evaluated with deterministic rubrics and code execution.`,
        plannedMinutes: 30,
        priority: 'HIGH',
        rationale: `Validate interview readiness under realistic company conditions for ${roleDoc.title}.`
    });
    // 8. Calculate available calendar days within horizon
    const startDate = new Date();
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + preferences.horizonWeeks * 7);
    const availableDays = [];
    const current = new Date(startDate);
    while (current < endDate) {
        const dayOfWeek = current.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
        if (preferences.studyDaysPerWeek.includes(dayOfWeek)) {
            availableDays.push(new Date(current));
        }
        current.setDate(current.getDate() + 1);
    }
    // 9. Fit tasks deterministically into available days respecting daily limits
    const scheduledTasks = [];
    const dayMinutesUsed = new Map();
    let schedulingNote;
    let taskIndex = 0;
    for (const day of availableDays) {
        const dayKey = day.toISOString().split('T')[0];
        let minutesUsedToday = dayMinutesUsed.get(dayKey) || 0;
        while (taskIndex < taskQueue.length) {
            const task = taskQueue[taskIndex];
            if (minutesUsedToday + task.plannedMinutes <= preferences.minutesPerDay) {
                scheduledTasks.push({ ...task, scheduledDate: new Date(day) });
                minutesUsedToday += task.plannedMinutes;
                dayMinutesUsed.set(dayKey, minutesUsedToday);
                taskIndex++;
            }
            else {
                break; // Day is full, move to next available day
            }
        }
        if (taskIndex >= taskQueue.length)
            break;
    }
    // 10. Check workload & deadline conflicts
    const totalRequiredMinutes = taskQueue.reduce((sum, t) => sum + t.plannedMinutes, 0);
    const totalAvailableMinutes = availableDays.length * preferences.minutesPerDay;
    if (taskIndex < taskQueue.length) {
        const remainingTasks = taskQueue.length - taskIndex;
        const deficitMinutes = totalRequiredMinutes - totalAvailableMinutes;
        schedulingNote = `Workload Alert: You have ${totalRequiredMinutes}m of planned curriculum, but only ${totalAvailableMinutes}m available across your ${preferences.horizonWeeks}-week window (${preferences.minutesPerDay}m/day). ${remainingTasks} task(s) could not be scheduled. Consider increasing daily study time by ~${Math.ceil(deficitMinutes / Math.max(availableDays.length, 1))}m/day or extending your planning horizon.`;
    }
    if (preferences.targetDate) {
        const target = new Date(preferences.targetDate);
        if (target < endDate) {
            const deadlineNote = `Deadline Alert: Your target completion date (${target.toISOString().split('T')[0]}) precedes the ${preferences.horizonWeeks}-week plan finish date (${endDate.toISOString().split('T')[0]}).`;
            schedulingNote = schedulingNote ? `${schedulingNote} ${deadlineNote}` : deadlineNote;
        }
    }
    // 11. Archive old active plans
    await StudyPlan.updateMany({ userId, status: 'ACTIVE' }, { status: 'ARCHIVED' });
    // Versioning
    const prevPlan = await StudyPlan.findOne({ userId }).sort({ version: -1 });
    const version = prevPlan ? prevPlan.version + 1 : 1;
    // 12. Persist new StudyPlan
    const plan = await StudyPlan.create({
        userId,
        studentId: profile._id,
        targetRoleId: profile.targetRole,
        targetRoleName: roleDoc.title || 'Unknown Role',
        targetCompanyName: companyDoc?.name,
        preferences,
        startDate,
        endDate,
        status: 'ACTIVE',
        version,
        totalTasksCount: scheduledTasks.length + previouslyCompletedTasks.length,
        completedTasksCount: previouslyCompletedTasks.length,
        totalPlannedMinutes: scheduledTasks.reduce((sum, t) => sum + t.plannedMinutes, 0),
        schedulingNote
    });
    // 13. Persist new StudyPlanTasks
    const taskDocsToInsert = scheduledTasks.map(t => ({
        planId: plan._id,
        userId,
        skillId: t.skillId,
        skillName: t.skillName,
        learningPathItemRef: t.learningPathItemRef,
        taskType: t.taskType,
        title: t.title,
        description: t.description,
        scheduledDate: t.scheduledDate,
        plannedMinutes: t.plannedMinutes,
        status: 'PLANNED',
        priority: t.priority,
        rationale: t.rationale,
        resourceUrl: t.resourceUrl
    }));
    // Re-link preserved completed tasks to the new plan so student sees their completed history
    const preservedTaskDocs = previouslyCompletedTasks.map(t => ({
        planId: plan._id,
        userId,
        skillId: t.skillId,
        skillName: t.skillName,
        learningPathItemRef: t.learningPathItemRef,
        taskType: t.taskType,
        title: t.title,
        description: t.description,
        scheduledDate: t.scheduledDate,
        plannedMinutes: t.plannedMinutes,
        status: 'COMPLETED',
        priority: t.priority,
        rationale: t.rationale,
        resourceUrl: t.resourceUrl,
        completedAt: t.completedAt
    }));
    const taskDocs = await StudyPlanTask.insertMany([...preservedTaskDocs, ...taskDocsToInsert]);
    return { plan, tasks: taskDocs, note: schedulingNote };
};
export const getCalendarTasks = async (userId, startDate, endDate) => {
    const plan = await StudyPlan.findOne({ userId, status: 'ACTIVE' });
    if (!plan)
        return { plan: null, tasks: [] };
    const tasks = await StudyPlanTask.find({
        planId: plan._id,
        userId,
        scheduledDate: { $gte: startDate, $lte: endDate }
    }).sort({ scheduledDate: 1 });
    return { plan, tasks };
};
