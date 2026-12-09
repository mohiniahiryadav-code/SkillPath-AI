import mongoose, { Schema } from 'mongoose';
const studyPlanSchema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'StudentProfile', required: true },
    targetRoleId: { type: Schema.Types.ObjectId, ref: 'JobRole', required: true },
    targetRoleName: { type: String, required: true },
    targetCompanyName: { type: String },
    preferences: {
        studyDaysPerWeek: [{ type: Number }],
        minutesPerDay: { type: Number, required: true },
        horizonWeeks: { type: Number, required: true },
        targetDate: { type: Date }
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    status: { type: String, enum: ['ACTIVE', 'COMPLETED', 'ARCHIVED'], default: 'ACTIVE' },
    version: { type: Number, default: 1 },
    totalTasksCount: { type: Number, default: 0 },
    completedTasksCount: { type: Number, default: 0 },
    totalPlannedMinutes: { type: Number, default: 0 },
    schedulingNote: { type: String }
}, { timestamps: true });
studyPlanSchema.index({ userId: 1, status: 1 });
export default mongoose.model('StudyPlan', studyPlanSchema);
