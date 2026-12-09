import mongoose, { Schema } from 'mongoose';
const companySchema = new Schema({
    name: { type: String, required: true, unique: true },
    description: { type: String },
    logoUrl: { type: String },
}, { timestamps: true });
export default mongoose.model('Company', companySchema);
