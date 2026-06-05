const mongoose = require('mongoose');

const chatRoomSchema = mongoose.Schema({
    jobId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'Job',
    },
    recruiterId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User',
    },
    studentId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User',
    },
    status: {
        type: String,
        enum: ['active', 'closed'],
        default: 'active',
    },
    conversationStatus: {
        type: String,
        enum: ['in_progress', 'interview_scheduled', 'selected', 'rejected'],
        default: 'in_progress',
    },
    interviewDate: {
        type: Date,
        default: null,
    },
    interviewConfirmed: {
        type: Boolean,
        default: false,
    },
    unreadStudent: {
        type: Number,
        default: 0,
    },
    unreadRecruiter: {
        type: Number,
        default: 0,
    },
}, {
    timestamps: true,
});

// Compound index to prevent duplicate rooms
chatRoomSchema.index({ jobId: 1, recruiterId: 1, studentId: 1 }, { unique: true });

module.exports = mongoose.model('ChatRoom', chatRoomSchema);
