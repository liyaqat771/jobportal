const Job = require('../models/Job');
const Application = require('../models/Application');
const CompanyProfile = require('../models/CompanyProfile');
const User = require('../models/User');
const ChatRoom = require('../models/ChatRoom');
const Message = require('../models/Message');
const CV = require('../models/CV');

// ============================================
// DASHBOARD STATS
// ============================================

// @desc    Get dashboard stats for the company
// @route   GET /api/company/stats
// @access  Private (Company)
const getDashboardStats = async (req, res) => {
    try {
        const jobs = await Job.find({ companyId: req.user._id });
        const jobIds = jobs.map(j => j._id);

        const totalJobs = jobs.length;
        const activeJobs = jobs.filter(j => j.status === 'active').length;
        const expiredJobs = jobs.filter(j => j.status === 'expired').length;
        const archivedJobs = jobs.filter(j => j.status === 'archived').length;

        const applications = await Application.find({ jobId: { $in: jobIds } });
        const totalApplications = applications.length;
        const shortlisted = applications.filter(a => a.status === 'shortlisted').length;
        const accepted = applications.filter(a => a.status === 'accepted').length;

        res.json({
            totalJobs,
            activeJobs,
            expiredJobs,
            archivedJobs,
            totalApplications,
            shortlisted,
            accepted,
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// ============================================
// COMPANY PROFILE
// ============================================

// @desc    Get company profile
// @route   GET /api/company/profile
// @access  Private (Company)
const getProfile = async (req, res) => {
    try {
        let profile = await CompanyProfile.findOne({ userId: req.user._id });

        if (!profile) {
            // Return basic info from user if profile doesn't exist yet
            return res.json({
                userId: req.user._id,
                companyName: req.user.name,
                industry: '',
                website: '',
                description: '',
                location: '',
                isApproved: false,
            });
        }

        res.json(profile);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update company profile
// @route   PUT /api/company/profile
// @access  Private (Company)
const updateProfile = async (req, res) => {
    try {
        const { companyName, industry, website, description, location } = req.body;

        let profile = await CompanyProfile.findOne({ userId: req.user._id });

        if (profile) {
            // Update existing profile
            profile.companyName = companyName || profile.companyName;
            profile.industry = industry || profile.industry;
            profile.website = website || profile.website;
            profile.description = description || profile.description;
            profile.location = location || profile.location;

            const updated = await profile.save();
            res.json(updated);
        } else {
            // Create new profile
            const newProfile = await CompanyProfile.create({
                userId: req.user._id,
                companyName: companyName || req.user.name,
                industry: industry || 'Technology',
                website,
                description,
                location,
            });
            res.status(201).json(newProfile);
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// ============================================
// JOB MANAGEMENT
// ============================================

// @desc    Create a new job
// @route   POST /api/company/jobs
// @access  Private (Company)
const createJob = async (req, res) => {
    try {
        const { title, description, requirements, salary, location, type, category, deadline } = req.body;

        if (!title || !description || !location || !type || !category) {
            return res.status(400).json({ message: 'Please fill in all required fields' });
        }

        const expiresAt = new Date(Date.now() + Job.JOB_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

        const job = await Job.create({
            companyId: req.user._id,
            title,
            description,
            requirements: requirements || [],
            salary,
            location,
            type,
            category,
            deadline: deadline || null,
            status: 'active',
            expiresAt,
        });

        res.status(201).json(job);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all jobs by this company
// @route   GET /api/company/jobs
// @access  Private (Company)
const getMyJobs = async (req, res) => {
    try {
        const jobs = await Job.find({ companyId: req.user._id }).sort({ createdAt: -1 });

        // Attach application count to each job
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

// @desc    Update a job
// @route   PUT /api/company/jobs/:id
// @access  Private (Company)
const updateJob = async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);

        if (!job) {
            return res.status(404).json({ message: 'Job not found' });
        }

        // Ensure the company owns this job
        if (job.companyId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized to update this job' });
        }

        const { title, description, requirements, salary, location, type, category, deadline, isActive, status } = req.body;

        job.title = title || job.title;
        job.description = description || job.description;
        job.requirements = requirements || job.requirements;
        job.salary = salary !== undefined ? salary : job.salary;
        job.location = location || job.location;
        job.type = type || job.type;
        job.category = category || job.category;
        job.deadline = deadline !== undefined ? deadline : job.deadline;

        // Handle status updates — support both new 'status' field and legacy 'isActive'
        if (status !== undefined) {
            job.status = status;
        } else if (isActive !== undefined) {
            job.status = isActive ? 'active' : 'archived';
        }

        const updated = await job.save();
        res.json(updated);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Renew an expired/archived job (reset expiry to 30 more days)
// @route   PUT /api/company/jobs/:id/renew
// @access  Private (Company)
const renewJob = async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);

        if (!job) {
            return res.status(404).json({ message: 'Job not found' });
        }

        if (job.companyId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized to renew this job' });
        }

        if (job.status === 'active') {
            return res.status(400).json({ message: 'This job is already active' });
        }

        job.status = 'active';
        job.expiresAt = new Date(Date.now() + Job.JOB_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

        const updated = await job.save();
        res.json({ message: `Job renewed! It will now expire on ${updated.expiresAt.toLocaleDateString()}.`, job: updated });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete (deactivate) a job
// @route   DELETE /api/company/jobs/:id
// @access  Private (Company)
const deleteJob = async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);

        if (!job) {
            return res.status(404).json({ message: 'Job not found' });
        }

        if (job.companyId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized to delete this job' });
        }

        await Job.findByIdAndDelete(req.params.id);
        res.json({ message: 'Job removed successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// ============================================
// APPLICATION MANAGEMENT
// ============================================

// @desc    Get all applications for company's jobs
// @route   GET /api/company/applications
// @access  Private (Company)
const getApplications = async (req, res) => {
    try {
        const jobs = await Job.find({ companyId: req.user._id });
        const jobIds = jobs.map(j => j._id);

        const applications = await Application.find({ jobId: { $in: jobIds } })
            .populate('studentId', 'name email')
            .populate('jobId', 'title type location')
            .populate('cvData')
            .sort({ createdAt: -1 });

        res.json(applications);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get CV data for a specific application
// @route   GET /api/company/applications/:id/cv
// @access  Private (Company)
const getApplicationCV = async (req, res) => {
    try {
        const application = await Application.findById(req.params.id)
            .populate('jobId', 'companyId')
            .populate('cvData');

        if (!application) {
            return res.status(404).json({ message: 'Application not found' });
        }

        // Ensure the company owns the job
        if (application.jobId.companyId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized to view this CV' });
        }

        if (application.cvSource === 'upload' && application.resumeUrl) {
            return res.json({ cvSource: 'upload', resumeUrl: application.resumeUrl });
        }

        if (application.cvSource === 'builder' && application.cvData) {
            return res.json({ cvSource: 'builder', cvData: application.cvData });
        }

        res.status(404).json({ message: 'No CV attached to this application' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update application status
// @route   PUT /api/company/applications/:id/status
// @access  Private (Company)
const updateApplicationStatus = async (req, res) => {
    try {
        const { status } = req.body;

        if (!['applied', 'shortlisted', 'accepted', 'rejected'].includes(status)) {
            return res.status(400).json({ message: 'Invalid status value' });
        }

        const application = await Application.findById(req.params.id).populate('jobId');

        if (!application) {
            return res.status(404).json({ message: 'Application not found' });
        }

        // Ensure the company owns the job this application belongs to
        if (application.jobId.companyId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized to update this application' });
        }

        application.status = status;
        const updated = await application.save();

        // ─── Auto-create chat room when shortlisted ───
        if (status === 'shortlisted') {
            try {
                // Create or get existing chat room (upsert to prevent duplicates)
                let chatRoom = await ChatRoom.findOne({
                    jobId: application.jobId._id,
                    recruiterId: req.user._id,
                    studentId: application.studentId,
                });

                if (!chatRoom) {
                    chatRoom = await ChatRoom.create({
                        jobId: application.jobId._id,
                        recruiterId: req.user._id,
                        studentId: application.studentId,
                        status: 'active',
                        unreadStudent: 1,
                    });

                    // Create welcome system message
                    await Message.create({
                        chatRoomId: chatRoom._id,
                        senderId: req.user._id,
                        messageText: `🎉 You have been shortlisted for "${application.jobId.title}". You may now communicate with the recruiter.`,
                        messageType: 'system',
                    });

                    // Emit real-time notification to the student
                    const io = req.app.get('io');
                    if (io) {
                        io.emit('shortlisted', {
                            studentId: application.studentId.toString(),
                            jobTitle: application.jobId.title,
                            chatRoomId: chatRoom._id,
                        });
                    }
                }
            } catch (chatErr) {
                console.error('Chat room creation error:', chatErr.message);
                // Don't fail the status update if chat creation fails
            }
        }

        // Re-populate for response
        await updated.populate('studentId', 'name email');
        await updated.populate('jobId', 'title type location');

        res.json(updated);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    getDashboardStats,
    getProfile,
    updateProfile,
    createJob,
    getMyJobs,
    updateJob,
    renewJob,
    deleteJob,
    getApplications,
    getApplicationCV,
    updateApplicationStatus,
};
