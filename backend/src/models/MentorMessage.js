import mongoose, { Schema } from 'mongoose';
const mentorMessageSchema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['USER', 'ASSISTANT'], required: true },
    content: { type: String, required: true },
    contextSources: [{ type: String }]
}, { timestamps: true });
export default mongoose.model('MentorMessage', mentorMessageSchema);
