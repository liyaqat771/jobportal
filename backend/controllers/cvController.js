const CV = require('../models/CV');

// @desc    Get current student's CV
// @route   GET /api/cv
// @access  Private (student)
const getCV = async (req, res) => {
    try {
        const cv = await CV.findOne({ userId: req.user._id });
        if (!cv) {
            return res.status(404).json({ message: 'No CV found. Start building one!' });
        }
        res.json(cv);
    } catch (error) {
        console.error('Error fetching CV:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Create or update student's CV (upsert)
// @route   POST /api/cv
// @access  Private (student)
const saveCV = async (req, res) => {
    try {
        const {
            templateId,
            personalInfo,
            education,
            experience,
            skills,
            projects,
            certifications,
        } = req.body;

        const cvData = {
            userId: req.user._id,
            templateId: templateId || 'classic',
            personalInfo: personalInfo || {},
            education: education || [],
            experience: experience || [],
            skills: skills || [],
            projects: projects || [],
            certifications: certifications || [],
        };

        const cv = await CV.findOneAndUpdate(
            { userId: req.user._id },
            cvData,
            { new: true, upsert: true, runValidators: true }
        );

        res.json({ message: 'CV saved successfully!', cv });
    } catch (error) {
        console.error('Error saving CV:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Delete student's CV
// @route   DELETE /api/cv
// @access  Private (student)
const deleteCV = async (req, res) => {
    try {
        const cv = await CV.findOneAndDelete({ userId: req.user._id });
        if (!cv) {
            return res.status(404).json({ message: 'No CV found to delete' });
        }
        res.json({ message: 'CV deleted successfully' });
    } catch (error) {
        console.error('Error deleting CV:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = { getCV, saveCV, deleteCV };
