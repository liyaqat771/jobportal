const Job = require('../models/Job');
const Application = require('../models/Application');
const User = require('../models/User');
const CompanyProfile = require('../models/CompanyProfile');
const CV = require('../models/CV');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ── Multer config for CV uploads ──
const cvUploadDir = path.join(__dirname, '..', 'uploads', 'cvs');
if (!fs.existsSync(cvUploadDir)) {
    fs.mkdirSync(cvUploadDir, { recursive: true });
}

const cvStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, cvUploadDir),
    filename: (req, file, cb) => {
        const uniqueName = `cv_${req.user._id}_${Date.now()}${path.extname(file.originalname)}`;
        cb(null, uniqueName);
    },
});

const cvUpload = multer({
    storage: cvStorage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
    fileFilter: (req, file, cb) => {
        const allowed = ['.pdf', '.doc', '.docx'];
        const ext = path.extname(file.originalname).toLowerCase();
        if (allowed.includes(ext)) {
            cb(null, true);
        } else {
            cb(new Error('Only PDF, DOC, and DOCX files are allowed'));
        }
    },
}).single('cvFile');

// ============================================
// PUBLIC — Browse Jobs
// ============================================

// @desc    Get all active jobs (public, with optional category filter)
// @route   GET /api/jobs
// @access  Public
const getPublicJobs = async (req, res) => {
    try {
        const { category, type, search } = req.query;

        const filter = { status: 'active' };

        if (category) {
            filter.category = category;
        }
        if (type) {
            filter.type = type;
        }
        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
                { location: { $regex: search, $options: 'i' } },
            ];
        }

        const jobs = await Job.find(filter)
            .sort({ createdAt: -1 })
            .lean();

        // Attach company name to each job
        const jobsWithCompany = await Promise.all(
            jobs.map(async (job) => {
                const companyProfile = await CompanyProfile.findOne({ userId: job.companyId });
                const user = await User.findById(job.companyId).select('name');
                const applicationCount = await Application.countDocuments({ jobId: job._id });
                return {
                    ...job,
                    companyName: companyProfile ? companyProfile.companyName : (user ? user.name : 'Unknown Company'),
                    applicationCount,
                };
            })
        );

        res.json(jobsWithCompany);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get a single job by ID (public)
// @route   GET /api/jobs/:id
// @access  Public
const getJobById = async (req, res) => {
    try {
        const job = await Job.findById(req.params.id).lean();

        if (!job) {
            return res.status(404).json({ message: 'Job not found' });
        }

        const companyProfile = await CompanyProfile.findOne({ userId: job.companyId });
        const user = await User.findById(job.companyId).select('name');
        const applicationCount = await Application.countDocuments({ jobId: job._id });

        res.json({
            ...job,
            companyName: companyProfile ? companyProfile.companyName : (user ? user.name : 'Unknown Company'),
            companyIndustry: companyProfile ? companyProfile.industry : '',
            companyLocation: companyProfile ? companyProfile.location : '',
            applicationCount,
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get category counts (public)
// @route   GET /api/jobs/categories
// @access  Public
const getCategoryCounts = async (req, res) => {
    try {
        const categories = ['Technology', 'Business & Finance', 'Design & Creative', 'Marketing', 'Engineering', 'Education', 'Healthcare', 'Government'];

        const counts = await Promise.all(
            categories.map(async (cat) => {
                const count = await Job.countDocuments({ category: cat, status: 'active' });
                return { category: cat, count };
            })
        );

        res.json(counts);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// ============================================
// STUDENT — Apply to Jobs
// ============================================

// @desc    Apply to a job (with CV upload or CV Builder)
// @route   POST /api/jobs/:id/apply
// @access  Private (Student)
const applyToJob = async (req, res) => {
    cvUpload(req, res, async (multerErr) => {
        try {
            if (multerErr) {
                return res.status(400).json({ message: multerErr.message });
            }

            const jobId = req.params.id;
            const studentId = req.user._id;
            const cvSource = req.body.cvSource || 'none';

            // Check if job exists and is active
            const job = await Job.findById(jobId);
            if (!job) {
                return res.status(404).json({ message: 'Job not found' });
            }
            if (job.status !== 'active') {
                return res.status(400).json({ message: 'This job is no longer accepting applications' });
            }

            // Check deadline
            if (job.deadline && new Date(job.deadline) < new Date()) {
                return res.status(400).json({ message: 'The application deadline has passed' });
            }

            // Check if already applied
            const existingApplication = await Application.findOne({ jobId, studentId });
            if (existingApplication) {
                return res.status(400).json({ message: 'You have already applied to this job' });
            }

            // Build application data
            const appData = {
                jobId,
                studentId,
                status: 'applied',
                cvSource,
            };

            if (cvSource === 'upload' && req.file) {
                // PDF/DOC uploaded
                appData.resumeUrl = `/uploads/cvs/${req.file.filename}`;
            } else if (cvSource === 'builder') {
                // Attach saved CV from CV Builder
                const savedCV = await CV.findOne({ userId: studentId });
                if (!savedCV) {
                    return res.status(400).json({ message: 'No saved CV found. Please build your CV first.' });
                }
                appData.cvData = savedCV._id;
            }

            const application = await Application.create(appData);

            res.status(201).json({ message: 'Application submitted successfully!', application });
        } catch (error) {
            res.status(500).json({ message: error.message });
        }
    });
};

// @desc    Get student's own applications
// @route   GET /api/jobs/my-applications
// @access  Private (Student)
const getMyApplications = async (req, res) => {
    try {
        const applications = await Application.find({ studentId: req.user._id })
            .populate('jobId', 'title type location salary category companyId')
            .sort({ createdAt: -1 });

        res.json(applications);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    getPublicJobs,
    getJobById,
    getCategoryCounts,
    applyToJob,
    getMyApplications,
};
