const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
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
} = require('../controllers/collegeController');

// All routes require authentication + college_admin role
router.use(protect, authorize('college_admin'));

// Profile
router.get('/profile', getProfile);
router.post('/profile', upsertProfile);

// Dashboard
router.get('/stats', getStats);

// Students
router.get('/students', getStudents);
router.put('/students/:id/status', updateStudentStatus);

// Companies
router.get('/companies', getCompanies);

// Campus Drives
router.post('/drives', createDrive);
router.get('/drives', getDrives);
router.put('/drives/:id', updateDrive);
router.delete('/drives/:id', deleteDrive);
router.get('/drives/:id/eligible-students', getEligibleStudents);

module.exports = router;
