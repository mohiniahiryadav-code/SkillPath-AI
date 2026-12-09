import StudentProfile from '../models/StudentProfile.js';
import Skill from '../models/Skill.js';
export const getProfile = async (req, res, next) => {
    try {
        const userId = req.user.id;
        let profile = await StudentProfile.findOne({ userId })
            .populate('skills.skillId')
            .populate('targetRole')
            .populate('targetCompany');
        if (!profile) {
            profile = await StudentProfile.create({ userId, skills: [] });
        }
        res.status(200).json({ success: true, data: profile });
    }
    catch (error) {
        next(error);
    }
};
export const getAllSkills = async (req, res, next) => {
    try {
        const skills = await Skill.find();
        res.status(200).json({ success: true, data: skills });
    }
    catch (error) {
        next(error);
    }
};
export const addSkill = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { skillId, proficiency, confidenceScore, source } = req.body;
        let profile = await StudentProfile.findOne({ userId });
        if (!profile) {
            profile = await StudentProfile.create({ userId, skills: [] });
        }
        // Check if skill exists
        const skillIndex = profile.skills.findIndex(s => s.skillId.toString() === skillId);
        if (skillIndex > -1) {
            profile.skills[skillIndex].proficiency = proficiency;
            profile.skills[skillIndex].confidenceScore = confidenceScore || profile.skills[skillIndex].confidenceScore;
        }
        else {
            profile.skills.push({ skillId, proficiency, confidenceScore: confidenceScore || 50, source: source || 'SELF_DECLARED' });
        }
        await profile.save();
        // repopulate
        profile = await StudentProfile.findById(profile._id).populate('skills.skillId');
        res.status(200).json({ success: true, data: profile });
    }
    catch (error) {
        next(error);
    }
};
