import mongoose, { Schema } from 'mongoose';
const skillGapSchema = new Schema({
    studentId: { type: Schema.Types.ObjectId, ref: 'StudentProfile', required: true },
    roleId: { type: Schema.Types.ObjectId, ref: 'JobRole', required: true },
    readinessScore: { type: Number, required: true },
    criticalGapsCount: { type: Number, required: true },
    matchedSkillsCount: { type: Number, required: true },
    totalRequiredSkills: { type: Number, required: true },
    summaryDiagnosis: { type: String },
    gaps: [
        {
            skillId: { type: Schema.Types.ObjectId, ref: 'Skill' },
            skillName: String,
            currentProficiency: Number,
            requiredProficiency: Number,
            gapSize: Number,
            classification: {
                type: String,
                enum: ['MASTERED', 'MINOR', 'MODERATE', 'MAJOR', 'CRITICAL']
            },
            importance: String,
            priority: {
                type: String,
                enum: ['HIGH', 'MEDIUM', 'LOW'],
                default: 'MEDIUM'
            },
            recommendation: String,
            estimatedHoursToClose: Number,
            isPrerequisiteMet: { type: Boolean, default: true },
            evidenceStatus: {
                type: String,
                enum: ['NOT_FOUND', 'UNVERIFIED', 'NEEDS_IMPROVEMENT', 'DEMONSTRATED', 'INSUFFICIENT_EVIDENCE'],
                default: 'NOT_FOUND'
            },
            source: {
                type: String,
                enum: ['NONE', 'SELF_DECLARED', 'ASSESSMENT', 'RESUME', 'VERIFIED'],
                default: 'NONE'
            },
            assessedAt: { type: Date },
            effectiveProficiency: { type: Number, default: 0 }
        }
    ]
}, { timestamps: true });
export default mongoose.model('SkillGapAnalysis', skillGapSchema);
