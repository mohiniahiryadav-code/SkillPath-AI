import multer from 'multer';
import StudentProfile from '../models/StudentProfile.js';
import Skill from '../models/Skill.js';
import { ErrorResponse } from '../utils/errorResponse.js';
import { parsePdfBuffer } from '../utils/pdfParser.js';
import { performSkillGapCalculation } from './analysisController.js';

const EXTRA_RESUME_ALIASES = {
    'c++': ['c++', 'cpp'],
    'c#': ['c#', 'csharp'],
    'html/css': ['html/css', 'html', 'html5', 'css', 'css3', 'tailwind css', 'tailwindcss'],
    'git/github': ['git/github', 'git', 'github'],
    'dsa': ['dsa', 'data structures and algorithms', 'data structures & algorithms'],
    'data structures': ['data structures', 'data structures and algorithms', 'data structures & algorithms'],
    'sql': ['sql', 'mysql', 'postgresql', 'sqlite'],
    'oop': ['oop', 'object-oriented programming', 'object oriented programming'],
    'dbms': ['dbms', 'database management system', 'database management systems'],
    'machine learning': ['machine learning', 'scikit-learn', 'sklearn'],
    'aws': ['aws', 'amazon web services'],
    'javascript': ['javascript', 'es6', 'ecmascript'],
    'typescript': ['typescript'],
    'node.js': ['node.js', 'nodejs'],
    'express.js': ['express.js', 'expressjs'],
    'react': ['react', 'react.js', 'reactjs'],
};

const getSkillSearchTerms = (skillName) => {
    const lower = skillName.toLowerCase().trim();
    const terms = new Set([lower]);
    if (lower.includes('/')) {
        for (const part of lower.split('/')) {
            const trimmed = part.trim();
            if (trimmed.length >= 2) {
                terms.add(trimmed);
            }
        }
    }
    const extra = EXTRA_RESUME_ALIASES[lower];
    if (extra) {
        extra.forEach((alias) => terms.add(alias));
    }
    return Array.from(terms);
};

export const matchesSkillInResume = (resumeText, skillName) => {
    const terms = getSkillSearchTerms(skillName);
    return terms.some((term) => {
        const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        // Use custom token boundaries so symbols like C++ and C# match accurately without false positives
        const regex = new RegExp(`(?<![a-z0-9_+#])${escaped}(?![a-z0-9_+#])`, 'i');
        return regex.test(resumeText);
    });
};
// Setup multer for memory storage
const storage = multer.memoryStorage();
export const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf') {
            cb(null, true);
        }
        else {
            cb(new Error('Only PDF files are allowed.'));
        }
    }
});
export const analyzeResume = async (req, res, next) => {
    try {
        if (!req.file) {
            return next(new ErrorResponse('Please upload a PDF resume', 400));
        }
        const userId = req.user.id;
        const profile = await StudentProfile.findOne({ userId });
        if (!profile) {
            return next(new ErrorResponse('Profile not found', 404));
        }
        // Parse PDF text
        const pdfData = await parsePdfBuffer(req.file.buffer);
        const resumeText = (pdfData.text || '').toLowerCase();
        // Fetch all master skills
        const allSkills = await Skill.find();
        const extractedSkillIds = [];
        const extractedSkills = [];
        // Symbol-safe & alias-aware skill extraction against Master Skill database
        for (const skill of allSkills) {
            if (matchesSkillInResume(resumeText, skill.name)) {
                extractedSkillIds.push(skill._id.toString());
                extractedSkills.push({
                    skillId: skill._id,
                    name: skill.name,
                    category: skill.category
                });
            }
        }
        // Update profile with unverified skills
        let addedCount = 0;
        for (const extSkill of extractedSkills) {
            const existing = profile.skills.find(s => s.skillId.toString() === extSkill.skillId.toString());
            if (!existing) {
                profile.skills.push({
                    skillId: extSkill.skillId,
                    proficiency: 30, // Base default for unverified resume match
                    confidenceScore: 50, // 50% confidence since it's just regex matching
                    source: 'RESUME'
                });
                addedCount++;
            }
            else if (existing.source === 'SELF_DECLARED') {
                // Upgrade confidence slightly if resume backs it up, but don't override verified assessment
                existing.confidenceScore = Math.max(existing.confidenceScore, 60);
            }
        }
        if (addedCount > 0) {
            await profile.save();
        }
        // Keep Skill-Gap Analysis & Career Twin synchronized with newly extracted resume skills
        let gapUpdated = false;
        if (profile.targetRole) {
            await performSkillGapCalculation(profile._id);
            gapUpdated = true;
        }
        res.status(200).json({
            success: true,
            data: {
                message: `Extracted ${extractedSkills.length} skills. Added ${addedCount} new unverified skills to profile.${gapUpdated ? ' Skill gap analysis updated.' : ''}`,
                extractedSkills,
                gapUpdated
            }
        });
    }
    catch (error) {
        next(error);
    }
};

export const getLatestResumeSkills = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const profile = await StudentProfile.findOne({ userId }).populate('skills.skillId');
        if (!profile) {
            return res.status(200).json({ success: true, data: { extractedSkills: [] } });
        }
        const extractedSkills = (profile.skills || [])
            .filter((s) => s.source === 'RESUME' && s.skillId)
            .map((s) => ({
            skillId: s.skillId._id,
            name: s.skillId.name,
            category: s.skillId.category
        }));
        res.status(200).json({
            success: true,
            data: {
                extractedSkills,
                message: extractedSkills.length > 0
                    ? `Showing ${extractedSkills.length} previously extracted resume skill(s) on your profile.`
                    : ''
            }
        });
    }
    catch (error) {
        next(error);
    }
};
