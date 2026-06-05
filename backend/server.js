require('dotenv').config();
const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const socketHandler = require('./socketHandler');

// Route imports
const authRoutes = require('./routes/authRoutes');
const companyRoutes = require('./routes/companyRoutes');
const adminRoutes = require('./routes/adminRoutes');
const jobRoutes = require('./routes/jobRoutes');
const cvRoutes = require('./routes/cvRoutes');
const collegeRoutes = require('./routes/collegeRoutes');
const chatRoutes = require('./routes/chatRoutes');

const Job = require('./models/Job');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

// Socket.io setup
const io = new Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST'],
    },
});

// Make io accessible to controllers
app.set('io', io);

// Initialize socket handler
socketHandler(io);

// Connect to MongoDB
connectDB();

// Auto-expire overdue jobs on startup and every hour
(async function startExpiryTimer() {
    // Run once on startup (after a short delay to let DB connect)
    setTimeout(async () => {
        try {
            const count = await Job.expireOverdueJobs();
            if (count > 0) console.log(`⏰ Auto-expired ${count} overdue job(s).`);
        } catch (err) {
            console.error('Expiry check error:', err.message);
        }
    }, 5000);

    // Then run every hour
    setInterval(async () => {
        try {
            const count = await Job.expireOverdueJobs();
            if (count > 0) console.log(`⏰ Auto-expired ${count} overdue job(s).`);
        } catch (err) {
            console.error('Expiry check error:', err.message);
        }
    }, 60 * 60 * 1000);
})();

// Middleware
// Enable CORS for frontend running on Live Server
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, '../frontend')));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/cv', cvRoutes);
app.use('/api/college', collegeRoutes);
app.use('/api/chat', chatRoutes);

// Frontend Routes - serve HTML pages
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend', 'index.html'));
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend', 'login.html'));
});

app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend', 'register.html'));
});

app.get('/company-dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend', 'company-dashboard.html'));
});

app.get('/admin-dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend', 'admin-dashboard.html'));
});

app.get('/jobs', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend', 'jobs.html'));
});

app.get('/cv-builder', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend', 'cv-builder.html'));
});

app.get('/college-dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend', 'college-dashboard.html'));
});

app.get('/chat', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend', 'chat.html'));
});

// Start server (using http server for Socket.io)
server.listen(PORT, () => {
    console.log(`🚀 Job Portal running at http://localhost:${PORT}`);
    console.log(`💬 Socket.io ready for real-time chat`);
});
