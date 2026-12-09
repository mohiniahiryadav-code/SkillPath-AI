import mongoose, { Schema } from 'mongoose';
const learningPathItemSchema = new Schema({
    skillId: { type: Schema.Types.ObjectId, ref: 'Skill', required: true },
    skillName: { type: String, required: true },
    resourceId: { type: Schema.Types.ObjectId, ref: 'LearningResource' },
    title: { type: String, required: true },
    type: { type: String, required: true },
    url: { type: String, required: true },
    status: { type: String, enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED'], default: 'PENDING' },
    order: { type: Number, required: true },
    estimatedHours: { type: Number, default: 10 },
    isAdaptiveRemediation: { type: Boolean, default: false },
    priority: { type: String, enum: ['HIGH', 'MEDIUM', 'LOW'], default: 'MEDIUM' },
    milestone: { type: String, default: 'Core Milestone' },
    recommendationReason: { type: String }
});
const learningPathSchema = new Schema({
    studentId: { type: Schema.Types.ObjectId, ref: 'StudentProfile', required: true },
    targetRoleId: { type: Schema.Types.ObjectId, ref: 'JobRole', required: true },
    items: [learningPathItemSchema],
    progress: { type: Number, default: 0 },
    totalEstimatedHours: { type: Number, default: 40 },
    status: { type: String, enum: ['ACTIVE', 'ARCHIVED', 'COMPLETED'], default: 'ACTIVE' }
}, { timestamps: true });
export default mongoose.model('LearningPath', learningPathSchema);
