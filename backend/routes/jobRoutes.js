const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
    getPublicJobs,
    getJobById,
    getCategoryCounts,
    applyToJob,
    getMyApplications,
} = require('../controllers/jobController');

// Public routes (no auth required)
router.get('/', getPublicJobs);
router.get('/categories', getCategoryCounts);
router.get('/my-applications', protect, authorize('student'), getMyApplications);
router.get('/:id', getJobById);

// Student-only routes
router.post('/:id/apply', protect, authorize('student'), applyToJob);

module.exports = router;
