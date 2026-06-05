// ═══════════════════════════════════════════
// HireHub Chat — Client JavaScript
// ═══════════════════════════════════════════

const API_BASE = 'http://localhost:3000/api';
let socket = null;
let currentUser = null;
let currentRoom = null;
let allRooms = [];
let typingTimeout = null;
let isEmojiOpen = false;

// ─── Common Emojis ───
const EMOJIS = [
    '😊', '😂', '❤️', '👍', '🎉', '🔥', '💼', '📄', '✅', '❌',
    '📅', '🕐', '💬', '👋', '🤝', '🎯', '💡', '⭐', '🚀', '📝',
    '😄', '😍', '🤔', '😎', '👏', '💪', '🙏', '📧', '📞', '🏢',
];

// ============================================
// AUTH GUARD & INIT
// ============================================
(function init() {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || 'null');

    if (!token || !user) {
        window.location.href = '/login';
        return;
    }

    currentUser = user;

    // Set dashboard link based on role
    const dashLink = document.getElementById('dashboardLink');
    if (user.role === 'company') {
        dashLink.href = '/company-dashboard';
        dashLink.textContent = 'Dashboard';
    } else if (user.role === 'admin') {
        dashLink.href = '/admin-dashboard';
        dashLink.textContent = 'Admin Dashboard';
    } else {
        dashLink.href = '/jobs';
        dashLink.textContent = 'Browse Jobs';
    }

    // Initialize Socket.io
    initSocket(token);

    // Load rooms
    loadRooms();

    // Build emoji grid
    buildEmojiGrid();

    // Check for room param in URL
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam) {
        setTimeout(() => openRoom(roomParam), 500);
    }
})();

// ============================================
// SOCKET.IO INITIALIZATION
// ============================================
function initSocket(token) {
    socket = io({
        auth: { token },
    });

    socket.on('connect', () => {
        console.log('🔌 Connected to chat server');
    });

    socket.on('connect_error', (err) => {
        console.error('Socket auth error:', err.message);
    });

    socket.on('newMessage', (message) => {
        if (currentRoom && message.chatRoomId === currentRoom._id) {
            appendMessage(message);
            scrollToBottom();
            // Mark as seen if we're viewing this room
            socket.emit('markSeen', currentRoom._id);
        }
        // Refresh room list for last message preview
        loadRooms();
    });

    socket.on('newNotification', (data) => {
        if (!currentRoom || data.roomId !== currentRoom._id) {
            showToast(`New message from ${data.message.senderId?.name || 'someone'}`, 'info');
        }
        loadRooms();
    });

    socket.on('userTyping', (data) => {
        if (currentRoom) {
            const indicator = document.getElementById('typingIndicator');
            indicator.classList.add('visible');
        }
    });

    socket.on('userStoppedTyping', () => {
        document.getElementById('typingIndicator').classList.remove('visible');
    });

    socket.on('messagesSeen', (data) => {
        // Update seen indicators
        document.querySelectorAll('.msg-seen').forEach(el => {
            el.textContent = '✓✓';
            el.style.color = '#6366f1';
        });
    });

    socket.on('userOnline', (data) => {
        updateOnlineStatus(data.userId, true);
    });

    socket.on('userOffline', (data) => {
        updateOnlineStatus(data.userId, false);
    });

    socket.on('shortlisted', (data) => {
        if (data.studentId === currentUser.id) {
            showToast(`🎉 You've been shortlisted for "${data.jobTitle}"! Chat is now available.`, 'success');
            loadRooms();
        }
    });
}

// ============================================
// API HELPER
// ============================================
async function apiRequest(endpoint, method = 'GET', body = null) {
    const token = localStorage.getItem('token');
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
    };
    if (body) {
        options.body = JSON.stringify(body);
    }

    const res = await fetch(`${API_BASE}${endpoint}`, options);
    const data = await res.json();

    if (!res.ok) {
        throw new Error(data.message || 'Something went wrong');
    }

    return data;
}

// ============================================
// LOAD & RENDER ROOMS
// ============================================
async function loadRooms() {
    try {
        allRooms = await apiRequest('/chat/rooms');
        renderRooms(allRooms);
    } catch (err) {
        console.error('Failed to load rooms:', err);
    }
}

function renderRooms(rooms) {
    const container = document.getElementById('roomsList');
    const emptyState = document.getElementById('roomsEmpty');

    if (rooms.length === 0) {
        container.innerHTML = '';
        container.appendChild(emptyState);
        emptyState.style.display = 'block';
        return;
    }

    emptyState.style.display = 'none';

    container.innerHTML = rooms.map(room => {
        const isCompany = currentUser.role === 'company';
        const partner = isCompany ? room.studentId : room.recruiterId;
        const partnerName = partner?.name || 'Unknown';
        const initial = partnerName.charAt(0).toUpperCase();
        const jobTitle = room.jobId?.title || 'Job';
        const unread = isCompany ? room.unreadRecruiter : room.unreadStudent;
        const isActive = currentRoom && currentRoom._id === room._id;

        // Last message preview
        let lastMsgText = '';
        let lastMsgTime = '';
        if (room.lastMessage) {
            if (room.lastMessage.messageType === 'system') {
                lastMsgText = '📋 ' + truncate(room.lastMessage.messageText, 35);
            } else if (room.lastMessage.messageType === 'file') {
                lastMsgText = '📎 File attachment';
            } else {
                const prefix = room.lastMessage.senderId === currentUser.id ? 'You: ' : '';
                lastMsgText = prefix + truncate(room.lastMessage.messageText, 35);
            }
            lastMsgTime = formatTimeShort(room.lastMessage.createdAt);
        }

        return `
            <div class="room-item ${isActive ? 'active' : ''}" onclick="openRoom('${room._id}')">
                <div class="room-avatar">
                    ${initial}
                    <div class="online-dot offline" id="dot-${partner?._id || ''}"></div>
                </div>
                <div class="room-info">
                    <div class="room-name">${escapeHtml(partnerName)}</div>
                    <div class="room-job">${escapeHtml(jobTitle)}</div>
                    ${lastMsgText ? `<div class="room-last-msg">${lastMsgText}</div>` : ''}
                </div>
                <div class="room-meta">
                    ${lastMsgTime ? `<span class="room-time">${lastMsgTime}</span>` : ''}
                    ${unread > 0 ? `<span class="unread-badge">${unread}</span>` : ''}
                </div>
            </div>`;
    }).join('');

    // Check online status for all partners
    rooms.forEach(room => {
        const partner = currentUser.role === 'company' ? room.studentId : room.recruiterId;
        if (partner && socket) {
            socket.emit('checkOnline', partner._id);
        }
    });
}

function filterRooms() {
    const query = document.getElementById('roomsSearch').value.toLowerCase();
    if (!query) {
        renderRooms(allRooms);
        return;
    }
    const filtered = allRooms.filter(room => {
        const isCompany = currentUser.role === 'company';
        const partner = isCompany ? room.studentId : room.recruiterId;
        const name = (partner?.name || '').toLowerCase();
        const job = (room.jobId?.title || '').toLowerCase();
        return name.includes(query) || job.includes(query);
    });
    renderRooms(filtered);
}

// ============================================
// OPEN A ROOM
// ============================================
async function openRoom(roomId) {
    try {
        // Leave previous room
        if (currentRoom && socket) {
            socket.emit('leaveRoom', currentRoom._id);
        }

        // Find room in allRooms
        let room = allRooms.find(r => r._id === roomId);
        if (!room) {
            await loadRooms();
            room = allRooms.find(r => r._id === roomId);
        }
        if (!room) return;

        currentRoom = room;

        // Join socket room
        if (socket) {
            socket.emit('joinRoom', roomId);
            socket.emit('markSeen', roomId);
        }

        // Mark as seen via API
        try {
            await apiRequest(`/chat/rooms/${roomId}/seen`, 'PUT');
        } catch (e) { /* ignore */ }

        // Show active chat view
        document.getElementById('noChatSelected').style.display = 'none';
        const activeView = document.getElementById('activeChatView');
        activeView.style.display = 'flex';

        // Set header
        const isCompany = currentUser.role === 'company';
        const partner = isCompany ? room.studentId : room.recruiterId;
        document.getElementById('chatAvatar').textContent = (partner?.name || '?').charAt(0).toUpperCase();
        document.getElementById('chatPartnerName').textContent = partner?.name || 'Unknown';

        // Check online
        if (partner && socket) {
            socket.emit('checkOnline', partner._id);
        }

        // Update conv status badge
        updateConvStatusBadge(room.conversationStatus);

        // Build header actions (company-only)
        const actionsEl = document.getElementById('chatHeaderActions');
        let actionsHtml = `<span class="conv-status-badge ${room.conversationStatus}" id="convStatusBadge">${formatConvStatus(room.conversationStatus)}</span>`;

        if (isCompany) {
            actionsHtml += `
                <button onclick="toggleStatusDropdown()">📋 Status</button>
                <button onclick="openInterviewModal()">📅 Interview</button>`;
        }
        actionsEl.innerHTML = actionsHtml;

        // Load messages
        await loadMessages(roomId);

        // Re-render room list to show active state
        renderRooms(allRooms);

        // Close mobile sidebar
        document.getElementById('roomsPanel').classList.remove('open');

        // Focus input
        document.getElementById('messageInput').focus();
    } catch (err) {
        console.error('Failed to open room:', err);
        showToast('Failed to open chat', 'error');
    }
}

// ============================================
// LOAD & RENDER MESSAGES
// ============================================
async function loadMessages(roomId) {
    try {
        const data = await apiRequest(`/chat/rooms/${roomId}/messages?limit=200`);
        const area = document.getElementById('messagesArea');
        area.innerHTML = '';

        let lastDate = '';

        data.messages.forEach(msg => {
            // Date separator
            const msgDate = new Date(msg.createdAt).toLocaleDateString('en-US', {
                year: 'numeric', month: 'long', day: 'numeric'
            });
            if (msgDate !== lastDate) {
                lastDate = msgDate;
                area.innerHTML += `<div class="date-separator">${msgDate}</div>`;
            }

            appendMessageHTML(area, msg);
        });

        scrollToBottom();
    } catch (err) {
        console.error('Failed to load messages:', err);
    }
}

function appendMessage(msg) {
    const area = document.getElementById('messagesArea');
    appendMessageHTML(area, msg);
}

function appendMessageHTML(area, msg) {
    const isSent = msg.senderId?._id === currentUser.id || msg.senderId === currentUser.id;
    const time = formatTime(msg.createdAt);

    if (msg.messageType === 'system') {
        area.innerHTML += `<div class="msg-system">${escapeHtml(msg.messageText)}</div>`;
        return;
    }

    if (msg.messageType === 'interview') {
        const isStudent = currentUser.role === 'student';
        let actionsHtml = '';
        if (isStudent && currentRoom && !currentRoom.interviewConfirmed) {
            actionsHtml = `
                <div class="interview-actions">
                    <button class="btn-confirm-interview" onclick="confirmInterview()">✅ Confirm</button>
                    <button class="btn-reschedule-interview" onclick="openRescheduleModal()">🔄 Reschedule</button>
                </div>`;
        }
        area.innerHTML += `
            <div class="msg-interview">
                <div class="interview-text">${escapeHtml(msg.messageText)}</div>
                ${actionsHtml}
            </div>`;
        return;
    }

    let contentHtml = '';
    if (msg.messageType === 'file' && msg.fileUrl) {
        contentHtml = `
            <div class="msg-bubble ${isSent ? '' : ''}">${msg.messageText ? escapeHtml(msg.messageText) : ''}</div>
            <a href="${msg.fileUrl}" target="_blank" class="msg-file" download>
                <span class="msg-file-icon">📎</span>
                <span class="msg-file-name">${escapeHtml(msg.fileName || 'Download File')}</span>
            </a>`;
    } else {
        contentHtml = `<div class="msg-bubble">${escapeHtml(msg.messageText)}</div>`;
    }

    const seenHtml = isSent
        ? `<span class="msg-seen">${msg.seen ? '✓✓' : '✓'}</span>`
        : '';

    area.innerHTML += `
        <div class="msg-wrapper ${isSent ? 'sent' : 'received'}">
            ${contentHtml}
            <div class="msg-meta">
                <span class="msg-time">${time}</span>
                ${seenHtml}
            </div>
        </div>`;
}

// ============================================
// SEND MESSAGE
// ============================================
async function sendMessage() {
    if (!currentRoom) return;

    const input = document.getElementById('messageInput');
    const text = input.value.trim();
    if (!text) return;

    input.value = '';
    input.style.height = 'auto';
    document.getElementById('sendBtn').disabled = true;

    // Stop typing indicator
    if (socket) {
        socket.emit('stopTyping', currentRoom._id);
    }

    // Send via socket for real-time
    if (socket) {
        socket.emit('sendMessage', {
            roomId: currentRoom._id,
            messageText: text,
        });
    }
}

function handleInputKeydown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
}

function handleInputTyping() {
    const input = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendBtn');
    sendBtn.disabled = !input.value.trim();

    // Auto-resize
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 120) + 'px';

    // Typing indicator
    if (socket && currentRoom) {
        socket.emit('typing', currentRoom._id);
        clearTimeout(typingTimeout);
        typingTimeout = setTimeout(() => {
            socket.emit('stopTyping', currentRoom._id);
        }, 2000);
    }
}

// ============================================
// FILE UPLOAD
// ============================================
async function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file || !currentRoom) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_BASE}/chat/rooms/${currentRoom._id}/upload`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
            body: formData,
        });

        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.message);
        }

        const message = await res.json();
        appendMessage(message);
        scrollToBottom();
        loadRooms();
        showToast('File uploaded!', 'success');
    } catch (err) {
        showToast(err.message || 'Upload failed', 'error');
    }

    event.target.value = '';
}

// ============================================
// INTERVIEW SCHEDULING
// ============================================
function openInterviewModal() {
    document.getElementById('interviewModal').classList.add('visible');
    // Set min date to now
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    document.getElementById('interviewDateTime').min = now.toISOString().slice(0, 16);
}

function closeInterviewModal() {
    document.getElementById('interviewModal').classList.remove('visible');
}

async function submitInterview() {
    const dateVal = document.getElementById('interviewDateTime').value;
    if (!dateVal || !currentRoom) return;

    try {
        await apiRequest(`/chat/rooms/${currentRoom._id}/interview`, 'POST', {
            interviewDate: dateVal,
        });
        closeInterviewModal();
        await loadMessages(currentRoom._id);
        scrollToBottom();
        loadRooms();
        showToast('Interview scheduled!', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function confirmInterview() {
    if (!currentRoom) return;
    try {
        await apiRequest(`/chat/rooms/${currentRoom._id}/interview/respond`, 'PUT', {
            action: 'confirm',
        });
        await loadMessages(currentRoom._id);
        scrollToBottom();
        showToast('Interview confirmed!', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function openRescheduleModal() {
    document.getElementById('rescheduleModal').classList.add('visible');
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    document.getElementById('rescheduleDateTime').min = now.toISOString().slice(0, 16);
}

function closeRescheduleModal() {
    document.getElementById('rescheduleModal').classList.remove('visible');
}

async function submitReschedule() {
    const dateVal = document.getElementById('rescheduleDateTime').value;
    if (!dateVal || !currentRoom) return;

    try {
        await apiRequest(`/chat/rooms/${currentRoom._id}/interview/respond`, 'PUT', {
            action: 'reschedule',
            newDate: dateVal,
        });
        closeRescheduleModal();
        await loadMessages(currentRoom._id);
        scrollToBottom();
        showToast('Reschedule proposed!', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ============================================
// CONVERSATION STATUS
// ============================================
function toggleStatusDropdown() {
    const dd = document.getElementById('statusDropdown');
    dd.classList.toggle('visible');
}

async function changeConvStatus(status) {
    if (!currentRoom) return;
    document.getElementById('statusDropdown').classList.remove('visible');

    try {
        await apiRequest(`/chat/rooms/${currentRoom._id}/status`, 'PUT', {
            conversationStatus: status,
        });
        currentRoom.conversationStatus = status;
        updateConvStatusBadge(status);
        await loadMessages(currentRoom._id);
        scrollToBottom();
        loadRooms();
        showToast('Status updated!', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function updateConvStatusBadge(status) {
    const badge = document.getElementById('convStatusBadge');
    if (badge) {
        badge.className = `conv-status-badge ${status}`;
        badge.textContent = formatConvStatus(status);
    }
}

function formatConvStatus(status) {
    const map = {
        in_progress: 'In Progress',
        interview_scheduled: 'Interview Scheduled',
        selected: 'Selected',
        rejected: 'Rejected',
    };
    return map[status] || status;
}

// ============================================
// EMOJI PICKER
// ============================================
function buildEmojiGrid() {
    const grid = document.getElementById('emojiGrid');
    grid.innerHTML = EMOJIS.map(e => `<button onclick="insertEmoji('${e}')">${e}</button>`).join('');
}

function toggleEmojiPicker() {
    isEmojiOpen = !isEmojiOpen;
    document.getElementById('emojiPicker').classList.toggle('visible', isEmojiOpen);
}

function insertEmoji(emoji) {
    const input = document.getElementById('messageInput');
    input.value += emoji;
    input.focus();
    handleInputTyping();
}

// Close emoji picker on click outside
document.addEventListener('click', (e) => {
    if (isEmojiOpen && !e.target.closest('.emoji-picker-popup') && !e.target.closest('.input-actions')) {
        isEmojiOpen = false;
        document.getElementById('emojiPicker').classList.remove('visible');
    }
    // Close status dropdown
    if (!e.target.closest('.status-dropdown') && !e.target.closest('.chat-header-actions button')) {
        document.getElementById('statusDropdown').classList.remove('visible');
    }
});

// ============================================
// ONLINE STATUS
// ============================================
function updateOnlineStatus(userId, isOnline) {
    // Update dot in rooms list
    const dot = document.getElementById(`dot-${userId}`);
    if (dot) {
        dot.classList.toggle('offline', !isOnline);
    }

    // Update header if this is current chat partner
    if (currentRoom) {
        const isCompany = currentUser.role === 'company';
        const partner = isCompany ? currentRoom.studentId : currentRoom.recruiterId;
        if (partner && partner._id === userId) {
            const statusEl = document.getElementById('chatPartnerStatus');
            statusEl.textContent = isOnline ? 'Online' : 'Offline';
            statusEl.className = `status-text ${isOnline ? '' : 'offline'}`;
        }
    }
}

// ============================================
// MOBILE TOGGLE
// ============================================
function toggleRoomsPanel() {
    document.getElementById('roomsPanel').classList.toggle('open');
}

// ============================================
// UTILITY FUNCTIONS
// ============================================
function scrollToBottom() {
    const area = document.getElementById('messagesArea');
    setTimeout(() => {
        area.scrollTop = area.scrollHeight;
    }, 50);
}

function formatTime(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function formatTimeShort(dateStr) {
    const d = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now - d) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return formatTime(dateStr);
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return d.toLocaleDateString('en-US', { weekday: 'short' });
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function truncate(str, len) {
    if (!str) return '';
    return str.length > len ? str.substring(0, len) + '…' : str;
}

function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
}

// ============================================
// TOAST
// ============================================
function showToast(message, type = 'info') {
    const existing = document.querySelector('.chat-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `chat-toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'toastIn 0.3s ease reverse forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}
