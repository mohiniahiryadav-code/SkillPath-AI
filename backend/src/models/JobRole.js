import mongoose, { Schema } from 'mongoose';
const jobRoleSchema = new Schema({
    title: { type: String, required: true },
    description: { type: String },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company' },
}, { timestamps: true });
export default mongoose.model('JobRole', jobRoleSchema);
