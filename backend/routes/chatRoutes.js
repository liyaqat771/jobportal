const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
    verifyRoomAccess,
    getChatRooms,
    getMessages,
    sendMessage,
    updateConversationStatus,
    markAsSeen,
    scheduleInterview,
    respondToInterview,
    uploadFile,
    getUnreadCount,
} = require('../controllers/chatController');

// All routes require authentication
router.use(protect);

// Get unread count (for navbar badge)
router.get('/unread-count', getUnreadCount);

// Get all chat rooms for logged-in user
router.get('/rooms', getChatRooms);

// Room-specific routes (all require room access verification)
router.get('/rooms/:roomId/messages', verifyRoomAccess, getMessages);
router.post('/rooms/:roomId/messages', verifyRoomAccess, sendMessage);
router.put('/rooms/:roomId/seen', verifyRoomAccess, markAsSeen);
router.post('/rooms/:roomId/upload', verifyRoomAccess, ...uploadFile);

// Company-only routes
router.put('/rooms/:roomId/status', verifyRoomAccess, authorize('company'), updateConversationStatus);
router.post('/rooms/:roomId/interview', verifyRoomAccess, authorize('company'), scheduleInterview);

// Student responds to interview
router.put('/rooms/:roomId/interview/respond', verifyRoomAccess, respondToInterview);

module.exports = router;
