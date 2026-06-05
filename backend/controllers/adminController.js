const User = require('../models/User');
const Job = require('../models/Job');
const Application = require('../models/Application');
const CompanyProfile = require('../models/CompanyProfile');
const StudentProfile = require('../models/StudentProfile');

// ============================================
// DASHBOARD STATS
// ============================================

// @desc    Get platform-wide stats
// @route   GET /api/admin/stats
// @access  Private (Admin)
const getStats = async (req, res) => {
    try {
        const totalUsers = await User.countDocuments({ role: { $ne: 'admin' } });
        const totalStudents = await User.countDocuments({ role: 'student' });
        const totalCompanies = await User.countDocuments({ role: 'company' });
        const totalJobs = await Job.countDocuments();
        const activeJobs = await Job.countDocuments({ isActive: true });
        const totalApplications = await Application.countDocuments();
        const pendingCompanies = await CompanyProfile.countDocuments({ isApproved: false });
        const bannedUsers = await User.countDocuments({ isActive: false });

        res.json({
            totalUsers,
            totalStudents,
            totalCompanies,
            totalJobs,
            activeJobs,
            totalApplications,
            pendingCompanies,
            bannedUsers,
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// ============================================
// USER MANAGEMENT
// ============================================

// @desc    Get all users (except admins)
// @route   GET /api/admin/users
// @access  Private (Admin)
const getAllUsers = async (req, res) => {
    try {
        const users = await User.find({ role: { $ne: 'admin' } })
            .select('-password')
            .sort({ createdAt: -1 });

        res.json(users);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Ban or unban a user
// @route   PUT /api/admin/users/:id/ban
// @access  Private (Admin)
const toggleBanUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (user.role === 'admin') {
            return res.status(400).json({ message: 'Cannot ban an admin user' });
        }

        user.isActive = !user.isActive;
        await user.save();

        res.json({
            message: user.isActive ? 'User has been unbanned' : 'User has been banned',
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isActive: user.isActive,
            },
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete a user permanently
// @route   DELETE /api/admin/users/:id
// @access  Private (Admin)
const deleteUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (user.role === 'admin') {
            return res.status(400).json({ message: 'Cannot delete an admin user' });
        }

        // Clean up related data
        if (user.role === 'company') {
            await CompanyProfile.deleteMany({ userId: user._id });
            const jobs = await Job.find({ companyId: user._id });
            const jobIds = jobs.map(j => j._id);
            await Application.deleteMany({ jobId: { $in: jobIds } });
            await Job.deleteMany({ companyId: user._id });
        } else if (user.role === 'student') {
            await StudentProfile.deleteMany({ userId: user._id });
            await Application.deleteMany({ studentId: user._id });
        }

        await User.findByIdAndDelete(req.params.id);

        res.json({ message: 'User and all related data deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// ============================================
// COMPANY MANAGEMENT
// ============================================

// @desc    Get all company profiles
// @route   GET /api/admin/companies
// @access  Private (Admin)
const getAllCompanies = async (req, res) => {
    try {
        const companies = await CompanyProfile.find()
            .populate('userId', 'name email isActive createdAt')
            .sort({ createdAt: -1 });

        res.json(companies);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Approve or reject a company
// @route   PUT /api/admin/companies/:id/approve
// @access  Private (Admin)
const toggleApproveCompany = async (req, res) => {
    try {
        const company = await CompanyProfile.findById(req.params.id);

        if (!company) {
            return res.status(404).json({ message: 'Company profile not found' });
        }

        company.isApproved = !company.isApproved;
        await company.save();

        // Re-populate for response
        await company.populate('userId', 'name email isActive createdAt');

        res.json({
            message: company.isApproved ? 'Company has been approved' : 'Company approval revoked',
            company,
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// ============================================
// JOB OVERSIGHT
// ============================================

// @desc    Get all jobs across the platform
// @route   GET /api/admin/jobs
// @access  Private (Admin)
const getAllJobs = async (req, res) => {
    try {
        const jobs = await Job.find()
            .populate('companyId', 'name email')
            .sort({ createdAt: -1 });

        // Attach application counts
        const jobsWithCounts = await Promise.all(
            jobs.map(async (job) => {
                const appCount = await Application.countDocuments({ jobId: job._id });
                return { ...job.toObject(), applicationCount: appCount };
            })
        );

        res.json(jobsWithCounts);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete any job
// @route   DELETE /api/admin/jobs/:id
// @access  Private (Admin)
const deleteJob = async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);

        if (!job) {
            return res.status(404).json({ message: 'Job not found' });
        }

        // Remove all applications for this job
        await Application.deleteMany({ jobId: job._id });
        await Job.findByIdAndDelete(req.params.id);

        res.json({ message: 'Job and its applications removed successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// ============================================
// APPLICATION OVERVIEW
// ============================================

// @desc    Get all applications across the platform
// @route   GET /api/admin/applications
// @access  Private (Admin)
const getAllApplications = async (req, res) => {
    try {
        const applications = await Application.find()
            .populate('studentId', 'name email')
            .populate('jobId', 'title type location')
            .sort({ createdAt: -1 });

        res.json(applications);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    getStats,
    getAllUsers,
    toggleBanUser,
    deleteUser,
    getAllCompanies,
    toggleApproveCompany,
    getAllJobs,
    deleteJob,
    getAllApplications,
};
