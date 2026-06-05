const CollegeProfile = require('../models/CollegeProfile');
const StudentProfile = require('../models/StudentProfile');
const CompanyProfile = require('../models/CompanyProfile');
const CampusDrive = require('../models/CampusDrive');
const User = require('../models/User');
const Application = require('../models/Application');

// ============================================
// COLLEGE PROFILE
// ============================================

// @desc    Get own college profile
// @route   GET /api/college/profile
const getProfile = async (req, res) => {
    try {
        const profile = await CollegeProfile.findOne({ userId: req.user._id });
        if (!profile) {
            return res.status(404).json({ message: 'College profile not found. Please create one.' });
        }
        res.json(profile);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create or update college profile
// @route   POST /api/college/profile
const upsertProfile = async (req, res) => {
    try {
        const { collegeName, university, location, website, establishedYear, description } = req.body;

        let profile = await CollegeProfile.findOne({ userId: req.user._id });

        if (profile) {
            profile.collegeName = collegeName || profile.collegeName;
            profile.university = university || profile.university;
            profile.location = location || profile.location;
            profile.website = website || profile.website;
            profile.establishedYear = establishedYear || profile.establishedYear;
            profile.description = description || profile.description;
            await profile.save();
        } else {
            profile = await CollegeProfile.create({
                userId: req.user._id,
                collegeName,
                university,
                location,
                website,
                establishedYear,
                description,
            });
        }

        res.status(201).json(profile);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// ============================================
// DASHBOARD STATS
// ============================================

// @desc    Get college dashboard stats
// @route   GET /api/college/stats
const getStats = async (req, res) => {
    try {
        const college = await CollegeProfile.findOne({ userId: req.user._id });
        if (!college) {
            return res.json({
                totalStudents: 0, placedStudents: 0, unplacedStudents: 0,
                activeDrives: 0, totalDrives: 0, totalCompanies: 0,
            });
        }

        const totalStudents = await StudentProfile.countDocuments({ collegeId: college._id });
        const placedStudents = await StudentProfile.countDocuments({ collegeId: college._id, placedStatus: 'placed' });
        const unplacedStudents = await StudentProfile.countDocuments({ collegeId: college._id, placedStatus: 'unplaced' });
        const totalDrives = await CampusDrive.countDocuments({ collegeId: college._id });
        const activeDrives = await CampusDrive.countDocuments({ collegeId: college._id, status: { $in: ['upcoming', 'ongoing'] } });
        const totalCompanies = await CompanyProfile.countDocuments({ isApproved: true });

        res.json({
            totalStudents,
            placedStudents,
            unplacedStudents,
            activeDrives,
            totalDrives,
            totalCompanies,
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// ============================================
// STUDENT MANAGEMENT (with filters)
// ============================================

// @desc    Get students with optional filters
// @route   GET /api/college/students?batch=2024&minCGPA=7&branch=CSE&status=unplaced
const getStudents = async (req, res) => {
    try {
        const { batch, minCGPA, branch, status, search } = req.query;

        const filter = {};

        // Filter by college if the college profile exists
        const college = await CollegeProfile.findOne({ userId: req.user._id });
        if (college) {
            filter.collegeId = college._id;
        }

        if (batch) filter.batch = batch;
        if (branch) filter.branch = { $regex: new RegExp(branch, 'i') };
        if (minCGPA) filter.cgpa = { $gte: parseFloat(minCGPA) };
        if (status) filter.placedStatus = status;

        let students = await StudentProfile.find(filter)
            .populate('userId', 'name email isActive createdAt')
            .sort({ cgpa: -1 });

        // Text search on name/email
        if (search) {
            const term = search.toLowerCase();
            students = students.filter(s =>
                s.userId &&
                (s.userId.name.toLowerCase().includes(term) ||
                    s.userId.email.toLowerCase().includes(term))
            );
        }

        res.json(students);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update a student's placement status
// @route   PUT /api/college/students/:id/status
const updateStudentStatus = async (req, res) => {
    try {
        const { placedStatus } = req.body;
        const student = await StudentProfile.findById(req.params.id);

        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }

        student.placedStatus = placedStatus;
        await student.save();

        await student.populate('userId', 'name email');
        res.json({ message: `Student marked as ${placedStatus}`, student });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// ============================================
// COMPANY LISTING (for inviting)
// ============================================

// @desc    Get all approved companies
// @route   GET /api/college/companies
const getCompanies = async (req, res) => {
    try {
        const companies = await CompanyProfile.find({ isApproved: true })
            .populate('userId', 'name email')
            .sort({ companyName: 1 });

        res.json(companies);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// ============================================
// CAMPUS DRIVES CRUD
// ============================================

// @desc    Create a campus drive
// @route   POST /api/college/drives
const createDrive = async (req, res) => {
    try {
        const college = await CollegeProfile.findOne({ userId: req.user._id });
        if (!college) {
            return res.status(400).json({ message: 'Please create a college profile first' });
        }

        const { title, description, driveDate, companies, eligibility } = req.body;

        const drive = await CampusDrive.create({
            collegeId: college._id,
            title,
            description,
            driveDate,
            companies: companies || [],
            eligibility: eligibility || {},
            createdBy: req.user._id,
        });

        res.status(201).json(drive);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all drives for this college
// @route   GET /api/college/drives
const getDrives = async (req, res) => {
    try {
        const college = await CollegeProfile.findOne({ userId: req.user._id });
        if (!college) {
            return res.json([]);
        }

        const drives = await CampusDrive.find({ collegeId: college._id })
            .populate('companies', 'companyName industry location')
            .sort({ driveDate: -1 });

        res.json(drives);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update a campus drive
// @route   PUT /api/college/drives/:id
const updateDrive = async (req, res) => {
    try {
        const drive = await CampusDrive.findById(req.params.id);
        if (!drive) {
            return res.status(404).json({ message: 'Drive not found' });
        }

        const { title, description, driveDate, companies, eligibility, status } = req.body;

        if (title) drive.title = title;
        if (description) drive.description = description;
        if (driveDate) drive.driveDate = driveDate;
        if (companies) drive.companies = companies;
        if (eligibility) drive.eligibility = eligibility;
        if (status) drive.status = status;

        await drive.save();
        await drive.populate('companies', 'companyName industry location');

        res.json(drive);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete a campus drive
// @route   DELETE /api/college/drives/:id
const deleteDrive = async (req, res) => {
    try {
        const drive = await CampusDrive.findById(req.params.id);
        if (!drive) {
            return res.status(404).json({ message: 'Drive not found' });
        }

        await CampusDrive.findByIdAndDelete(req.params.id);
        res.json({ message: 'Campus drive deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get eligible students for a specific drive
// @route   GET /api/college/drives/:id/eligible-students
const getEligibleStudents = async (req, res) => {
    try {
        const drive = await CampusDrive.findById(req.params.id);
        if (!drive) {
            return res.status(404).json({ message: 'Drive not found' });
        }

        const filter = { collegeId: drive.collegeId };

        if (drive.eligibility.minCGPA) {
            filter.cgpa = { $gte: drive.eligibility.minCGPA };
        }
        if (drive.eligibility.branches && drive.eligibility.branches.length > 0) {
            filter.branch = { $in: drive.eligibility.branches };
        }
        if (drive.eligibility.batches && drive.eligibility.batches.length > 0) {
            filter.batch = { $in: drive.eligibility.batches };
        }

        const students = await StudentProfile.find(filter)
            .populate('userId', 'name email')
            .sort({ cgpa: -1 });

        res.json(students);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    getProfile,
    upsertProfile,
    getStats,
    getStudents,
    updateStudentStatus,
    getCompanies,
    createDrive,
    getDrives,
    updateDrive,
    deleteDrive,
    getEligibleStudents,
};
