import mongoose, { Schema } from 'mongoose';
const mentorshipRequestSchema = new Schema({
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    alumniId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['PENDING', 'ACCEPTED', 'REJECTED', 'COMPLETED'], default: 'PENDING' },
    message: { type: String, required: true },
    responseMessage: { type: String },
    meetingLink: { type: String }
}, { timestamps: true });
export default mongoose.model('MentorshipRequest', mentorshipRequestSchema);
