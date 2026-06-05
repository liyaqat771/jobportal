const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
    getStats,
    getAllUsers,
    toggleBanUser,
    deleteUser,
    getAllCompanies,
    toggleApproveCompany,
    getAllJobs,
    deleteJob,
    getAllApplications,
} = require('../controllers/adminController');

// All routes require authentication + admin role
router.use(protect, authorize('admin'));

// Dashboard
router.get('/stats', getStats);

// Users
router.get('/users', getAllUsers);
router.put('/users/:id/ban', toggleBanUser);
router.delete('/users/:id', deleteUser);

// Companies
router.get('/companies', getAllCompanies);
router.put('/companies/:id/approve', toggleApproveCompany);

// Jobs
router.get('/jobs', getAllJobs);
router.delete('/jobs/:id', deleteJob);

// Applications
router.get('/applications', getAllApplications);

module.exports = router;
