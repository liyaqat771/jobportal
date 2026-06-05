const mongoose = require('mongoose');

const messageSchema = mongoose.Schema({
    chatRoomId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'ChatRoom',
        index: true,
    },
    senderId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User',
    },
    messageText: {
        type: String,
        default: '',
    },
    fileUrl: {
        type: String,
        default: null,
    },
    fileName: {
        type: String,
        default: null,
    },
    messageType: {
        type: String,
        enum: ['text', 'file', 'system', 'interview'],
        default: 'text',
    },
    seen: {
        type: Boolean,
        default: false,
    },
}, {
    timestamps: true,
});

module.exports = mongoose.model('Message', messageSchema);
