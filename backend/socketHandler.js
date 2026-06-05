const jwt = require('jsonwebtoken');
const User = require('./models/User');
const Message = require('./models/Message');
const ChatRoom = require('./models/ChatRoom');

// Track online users: userId -> Set of socketIds
const onlineUsers = new Map();

function socketHandler(io) {
    // JWT authentication middleware for Socket.io
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth.token || socket.handshake.query.token;
            if (!token) return next(new Error('Authentication required'));

            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const user = await User.findById(decoded.id).select('-password');
            if (!user) return next(new Error('User not found'));

            socket.user = user;
            next();
        } catch (err) {
            next(new Error('Invalid token'));
        }
    });

    io.on('connection', (socket) => {
        const userId = socket.user._id.toString();

        // Track online status
        if (!onlineUsers.has(userId)) {
            onlineUsers.set(userId, new Set());
        }
        onlineUsers.get(userId).add(socket.id);

        // Broadcast online status
        io.emit('userOnline', { userId });

        console.log(`🔌 ${socket.user.name} connected (${socket.id})`);

        // ─── Join a chat room ───
        socket.on('joinRoom', async (roomId) => {
            try {
                const room = await ChatRoom.findById(roomId);
                if (!room) return;

                // Verify user belongs to this room
                if (room.recruiterId.toString() !== userId && room.studentId.toString() !== userId) {
                    return socket.emit('error', { message: 'Access denied' });
                }

                socket.join(roomId);
                socket.currentRoom = roomId;
            } catch (err) {
                socket.emit('error', { message: 'Failed to join room' });
            }
        });

        // ─── Leave a chat room ───
        socket.on('leaveRoom', (roomId) => {
            socket.leave(roomId);
            if (socket.currentRoom === roomId) {
                socket.currentRoom = null;
            }
        });

        // ─── Send a message ───
        socket.on('sendMessage', async (data) => {
            try {
                const { roomId, messageText } = data;
                if (!roomId || !messageText || !messageText.trim()) return;

                const room = await ChatRoom.findById(roomId);
                if (!room) return;

                // Verify access
                if (room.recruiterId.toString() !== userId && room.studentId.toString() !== userId) {
                    return;
                }

                const message = await Message.create({
                    chatRoomId: roomId,
                    senderId: socket.user._id,
                    messageText: messageText.trim(),
                    messageType: 'text',
                });

                // Update unread counter
                if (userId === room.recruiterId.toString()) {
                    room.unreadStudent += 1;
                } else {
                    room.unreadRecruiter += 1;
                }
                await room.save();

                const populated = await message.populate('senderId', 'name email role');

                // Broadcast to everyone in the room
                io.to(roomId).emit('newMessage', populated);

                // Also notify the other user if they're not in this room
                const otherUserId = userId === room.recruiterId.toString()
                    ? room.studentId.toString()
                    : room.recruiterId.toString();

                if (onlineUsers.has(otherUserId)) {
                    onlineUsers.get(otherUserId).forEach(sid => {
                        io.to(sid).emit('newNotification', {
                            roomId,
                            message: populated,
                        });
                    });
                }
            } catch (err) {
                socket.emit('error', { message: 'Failed to send message' });
            }
        });

        // ─── Typing indicators ───
        socket.on('typing', (roomId) => {
            socket.to(roomId).emit('userTyping', {
                userId,
                name: socket.user.name,
            });
        });

        socket.on('stopTyping', (roomId) => {
            socket.to(roomId).emit('userStoppedTyping', { userId });
        });

        // ─── Mark messages as seen ───
        socket.on('markSeen', async (roomId) => {
            try {
                await Message.updateMany(
                    { chatRoomId: roomId, senderId: { $ne: socket.user._id }, seen: false },
                    { $set: { seen: true } }
                );

                const room = await ChatRoom.findById(roomId);
                if (room) {
                    if (userId === room.recruiterId.toString()) {
                        room.unreadRecruiter = 0;
                    } else {
                        room.unreadStudent = 0;
                    }
                    await room.save();
                }

                socket.to(roomId).emit('messagesSeen', { seenBy: userId });
            } catch (err) {
                // Silent fail
            }
        });

        // ─── Get online status of a user ───
        socket.on('checkOnline', (targetUserId) => {
            const isOnline = onlineUsers.has(targetUserId) && onlineUsers.get(targetUserId).size > 0;
            socket.emit('onlineStatus', { userId: targetUserId, isOnline });
        });

        // ─── Disconnect ───
        socket.on('disconnect', () => {
            console.log(`🔌 ${socket.user.name} disconnected (${socket.id})`);

            if (onlineUsers.has(userId)) {
                onlineUsers.get(userId).delete(socket.id);
                if (onlineUsers.get(userId).size === 0) {
                    onlineUsers.delete(userId);
                    io.emit('userOffline', { userId });
                }
            }
        });
    });
}

module.exports = socketHandler;
