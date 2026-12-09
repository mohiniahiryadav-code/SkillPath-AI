import mongoose, { Schema } from 'mongoose';
const skillSchema = new Schema({
    name: { type: String, required: true, unique: true },
    category: {
        type: String,
        enum: ['TECHNICAL', 'SOFT', 'FRAMEWORK', 'DATABASE', 'DEVOPS'],
        default: 'TECHNICAL'
    },
    level: {
        type: String,
        enum: ['FOUNDATIONAL', 'INTERMEDIATE', 'ADVANCED'],
        default: 'FOUNDATIONAL'
    },
    domain: { type: String, default: 'General' },
    description: { type: String },
    prerequisites: [{ type: Schema.Types.ObjectId, ref: 'Skill' }],
}, { timestamps: true });
export default mongoose.model('Skill', skillSchema);
