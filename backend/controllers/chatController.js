const ChatRoom = require('../models/ChatRoom');
const Message = require('../models/Message');
const Job = require('../models/Job');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ============================================
// MULTER CONFIG FOR FILE UPLOADS
// ============================================
const uploadDir = path.join(__dirname, '..', 'uploads', 'chat');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1E9)}${path.extname(file.originalname)}`;
        cb(null, uniqueName);
    },
});

const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
    fileFilter: (req, file, cb) => {
        const allowed = /pdf|doc|docx|txt|png|jpg|jpeg|gif|zip|pptx|xlsx/;
        const ext = allowed.test(path.extname(file.originalname).toLowerCase());
        if (ext) cb(null, true);
        else cb(new Error('Only documents and images are allowed'));
    },
});

// ============================================
// MIDDLEWARE — verify user belongs to room
// ============================================
const verifyRoomAccess = async (req, res, next) => {
    try {
        const room = await ChatRoom.findById(req.params.roomId);
        if (!room) return res.status(404).json({ message: 'Chat room not found' });

        const userId = req.user._id.toString();
        if (room.recruiterId.toString() !== userId && room.studentId.toString() !== userId) {
            return res.status(403).json({ message: 'You do not have access to this chat room' });
        }

        req.chatRoom = room;
        next();
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// ============================================
// GET /api/chat/rooms — list rooms for user
// ============================================
const getChatRooms = async (req, res) => {
    try {
        const userId = req.user._id;
        const filter = req.user.role === 'company'
            ? { recruiterId: userId }
            : { studentId: userId };

        const rooms = await ChatRoom.find(filter)
            .populate('jobId', 'title')
            .populate('recruiterId', 'name email')
            .populate('studentId', 'name email')
            .sort({ updatedAt: -1 });

        // Attach last message to each room
        const roomsWithLastMsg = await Promise.all(
            rooms.map(async (room) => {
                const lastMessage = await Message.findOne({ chatRoomId: room._id })
                    .sort({ createdAt: -1 })
                    .select('messageText messageType senderId createdAt');
                return { ...room.toObject(), lastMessage };
            })
        );

        res.json(roomsWithLastMsg);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// ============================================
// GET /api/chat/rooms/:roomId/messages
// ============================================
const getMessages = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        const skip = (page - 1) * limit;

        const messages = await Message.find({ chatRoomId: req.params.roomId })
            .populate('senderId', 'name email role')
            .sort({ createdAt: 1 })
            .skip(skip)
            .limit(limit);

        const total = await Message.countDocuments({ chatRoomId: req.params.roomId });

        res.json({ messages, total, page, pages: Math.ceil(total / limit) });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// ============================================
// POST /api/chat/rooms/:roomId/messages (REST fallback)
// ============================================
const sendMessage = async (req, res) => {
    try {
        const { messageText } = req.body;
        if (!messageText || !messageText.trim()) {
            return res.status(400).json({ message: 'Message text is required' });
        }

        const message = await Message.create({
            chatRoomId: req.params.roomId,
            senderId: req.user._id,
            messageText: messageText.trim(),
            messageType: 'text',
        });

        // Update unread counter
        const room = req.chatRoom;
        if (req.user._id.toString() === room.recruiterId.toString()) {
            room.unreadStudent += 1;
        } else {
            room.unreadRecruiter += 1;
        }
        await room.save();

        const populated = await message.populate('senderId', 'name email role');
        res.status(201).json(populated);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// ============================================
// PUT /api/chat/rooms/:roomId/status
// ============================================
const updateConversationStatus = async (req, res) => {
    try {
        const { conversationStatus } = req.body;
        const valid = ['in_progress', 'interview_scheduled', 'selected', 'rejected'];
        if (!valid.includes(conversationStatus)) {
            return res.status(400).json({ message: 'Invalid conversation status' });
        }

        const room = req.chatRoom;
        room.conversationStatus = conversationStatus;
        await room.save();

        // Create system message
        const statusLabels = {
            in_progress: 'In Progress',
            interview_scheduled: 'Interview Scheduled',
            selected: 'Selected ✓',
            rejected: 'Rejected',
        };
        await Message.create({
            chatRoomId: room._id,
            senderId: req.user._id,
            messageText: `Conversation status updated to: ${statusLabels[conversationStatus]}`,
            messageType: 'system',
        });

        res.json(room);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// ============================================
// PUT /api/chat/rooms/:roomId/seen
// ============================================
const markAsSeen = async (req, res) => {
    try {
        await Message.updateMany(
            {
                chatRoomId: req.params.roomId,
                senderId: { $ne: req.user._id },
                seen: false,
            },
            { $set: { seen: true } }
        );

        // Reset unread counter
        const room = req.chatRoom;
        if (req.user._id.toString() === room.recruiterId.toString()) {
            room.unreadRecruiter = 0;
        } else {
            room.unreadStudent = 0;
        }
        await room.save();

        res.json({ message: 'Messages marked as seen' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// ============================================
// POST /api/chat/rooms/:roomId/interview
// ============================================
const scheduleInterview = async (req, res) => {
    try {
        const { interviewDate } = req.body;
        if (!interviewDate) {
            return res.status(400).json({ message: 'Interview date is required' });
        }

        const room = req.chatRoom;
        room.interviewDate = new Date(interviewDate);
        room.interviewConfirmed = false;
        room.conversationStatus = 'interview_scheduled';
        await room.save();

        // Create interview message
        const formattedDate = new Date(interviewDate).toLocaleString('en-US', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
            hour: '2-digit', minute: '2-digit',
        });
        await Message.create({
            chatRoomId: room._id,
            senderId: req.user._id,
            messageText: `📅 Interview scheduled for ${formattedDate}. Please confirm or request a change.`,
            messageType: 'interview',
        });

        res.json(room);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// ============================================
// PUT /api/chat/rooms/:roomId/interview/respond
// ============================================
const respondToInterview = async (req, res) => {
    try {
        const { action, newDate } = req.body; // action: 'confirm' or 'reschedule'

        const room = req.chatRoom;

        if (action === 'confirm') {
            room.interviewConfirmed = true;
            await room.save();

            await Message.create({
                chatRoomId: room._id,
                senderId: req.user._id,
                messageText: '✅ Interview confirmed! Looking forward to it.',
                messageType: 'interview',
            });
        } else if (action === 'reschedule' && newDate) {
            room.interviewDate = new Date(newDate);
            room.interviewConfirmed = false;
            await room.save();

            const formattedDate = new Date(newDate).toLocaleString('en-US', {
                weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
                hour: '2-digit', minute: '2-digit',
            });
            await Message.create({
                chatRoomId: room._id,
                senderId: req.user._id,
                messageText: `🔄 Reschedule requested. Proposed new time: ${formattedDate}`,
                messageType: 'interview',
            });
        } else {
            return res.status(400).json({ message: 'Invalid action or missing date' });
        }

        res.json(room);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// ============================================
// POST /api/chat/rooms/:roomId/upload
// ============================================
const uploadFile = [
    upload.single('file'),
    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({ message: 'No file uploaded' });
            }

            const message = await Message.create({
                chatRoomId: req.params.roomId,
                senderId: req.user._id,
                messageText: req.body.caption || req.file.originalname,
                fileUrl: `/uploads/chat/${req.file.filename}`,
                fileName: req.file.originalname,
                messageType: 'file',
            });

            // Update unread counter
            const room = req.chatRoom;
            if (req.user._id.toString() === room.recruiterId.toString()) {
                room.unreadStudent += 1;
            } else {
                room.unreadRecruiter += 1;
            }
            await room.save();

            const populated = await message.populate('senderId', 'name email role');
            res.status(201).json(populated);
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    },
];

// ============================================
// GET /api/chat/unread-count
// ============================================
const getUnreadCount = async (req, res) => {
    try {
        const userId = req.user._id;
        const isCompany = req.user.role === 'company';

        const filter = isCompany ? { recruiterId: userId } : { studentId: userId };
        const rooms = await ChatRoom.find(filter);

        const totalUnread = rooms.reduce((sum, room) => {
            return sum + (isCompany ? room.unreadRecruiter : room.unreadStudent);
        }, 0);

        res.json({ unreadCount: totalUnread });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

module.exports = {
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
};
