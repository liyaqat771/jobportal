const express = require('express');
const router = express.Router();
const { getCV, saveCV, deleteCV } = require('../controllers/cvController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/', protect, authorize('student'), getCV);
router.post('/', protect, authorize('student'), saveCV);
router.delete('/', protect, authorize('student'), deleteCV);

module.exports = router;
