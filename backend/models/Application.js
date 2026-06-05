const mongoose = require('mongoose');

const applicationSchema = mongoose.Schema({
    jobId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'Job',
    },
    studentId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User',
    },
    resumeUrl: String,
    coverLetter: String,
    cvSource: {
        type: String,
        enum: ['upload', 'builder', 'none'],
        default: 'none',
    },
    cvData: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'CV',
    },
    status: {
        type: String,
        enum: ['applied', 'shortlisted', 'accepted', 'rejected'],
        default: 'applied'
    }
}, { timestamps: true });

module.exports = mongoose.model('Application', applicationSchema);
