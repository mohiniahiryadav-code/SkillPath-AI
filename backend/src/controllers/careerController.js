import Company from '../models/Company.js';
import JobRole from '../models/JobRole.js';
import StudentProfile from '../models/StudentProfile.js';
import mongoose from 'mongoose';
export const getCompanies = async (req, res, next) => {
    try {
        const companies = await Company.find();
        res.status(200).json({ success: true, data: companies });
    }
    catch (error) {
        next(error);
    }
};
export const getRoles = async (req, res, next) => {
    try {
        const roles = await JobRole.find().populate('companyId', 'name');
        res.status(200).json({ success: true, data: roles });
    }
    catch (error) {
        next(error);
    }
};
export const setTargetCareer = async (req, res, next) => {
    try {
        const { companyId, roleId } = req.body;
        const userId = req.user.id;
        let profile = await StudentProfile.findOne({ userId });
        if (!profile) {
            profile = await StudentProfile.create({
                userId,
                targetCompany: companyId,
                targetRole: roleId,
                skills: []
            });
        }
        else {
            profile.targetCompany = companyId;
            profile.targetRole = roleId;
            await profile.save();
        }
        res.status(200).json({ success: true, data: profile });
    }
    catch (error) {
        next(error);
    }
};
export const getTargetCareer = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const profile = await StudentProfile.findOne({ userId })
            .populate('targetCompany')
            .populate('targetRole');
        if (!profile) {
            return res.status(200).json({ success: true, data: null });
        }
        let requiredSkills = [];
        if (profile.targetRole) {
            // Need to import RoleSkillRequirement at the top if not already, wait, it's not imported!
            // Let me just send the IDs or I can add the import.
            const reqs = await mongoose.model('RoleSkillRequirement').find({ roleId: profile.targetRole._id }).populate('skillId');
            requiredSkills = reqs.map(r => r.skillId);
        }
        res.status(200).json({
            success: true,
            data: {
                roleId: profile.targetRole ? profile.targetRole._id : null,
                roleName: profile.targetRole ? profile.targetRole.title : null,
                companyId: profile.targetCompany ? profile.targetCompany._id : null,
                companyName: profile.targetCompany ? profile.targetCompany.name : null,
                requiredSkills
            }
        });
    }
    catch (error) {
        next(error);
    }
};
