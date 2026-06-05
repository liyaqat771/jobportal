const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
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
} = require('../controllers/companyController');

// All routes require authentication + company role
router.use(protect, authorize('company'));

// Dashboard
router.get('/stats', getDashboardStats);

// Profile
router.get('/profile', getProfile);
router.put('/profile', updateProfile);

// Jobs
router.post('/jobs', createJob);
router.get('/jobs', getMyJobs);
router.put('/jobs/:id', updateJob);
router.put('/jobs/:id/renew', renewJob);
router.delete('/jobs/:id', deleteJob);

// Applications
router.get('/applications', getApplications);
router.get('/applications/:id/cv', getApplicationCV);
router.put('/applications/:id/status', updateApplicationStatus);

module.exports = router;
