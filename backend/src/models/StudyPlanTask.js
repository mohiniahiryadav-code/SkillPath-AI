import mongoose, { Schema } from 'mongoose';
const studyPlanTaskSchema = new Schema({
    planId: { type: Schema.Types.ObjectId, ref: 'StudyPlan', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    skillId: { type: Schema.Types.ObjectId, ref: 'Skill', required: true },
    skillName: { type: String, required: true },
    learningPathItemRef: { type: Schema.Types.ObjectId },
    taskType: { type: String, enum: ['LEARN', 'REVISE', 'ASSESS', 'INTERVIEW_PRACTICE'], required: true },
    title: { type: String, required: true },
    description: { type: String },
    scheduledDate: { type: Date, required: true },
    plannedMinutes: { type: Number, required: true },
    status: {
        type: String,
        enum: ['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED', 'RESCHEDULED'],
        default: 'PLANNED'
    },
    priority: { type: String, enum: ['HIGH', 'MEDIUM', 'LOW'], default: 'MEDIUM' },
    rationale: { type: String },
    resourceUrl: { type: String },
    completedAt: { type: Date },
    skippedAt: { type: Date }
}, { timestamps: true });
studyPlanTaskSchema.index({ planId: 1, scheduledDate: 1 });
studyPlanTaskSchema.index({ userId: 1, scheduledDate: 1 });
export default mongoose.model('StudyPlanTask', studyPlanTaskSchema);
