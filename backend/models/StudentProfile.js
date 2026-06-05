const mongoose = require('mongoose');

const studentProfileSchema = mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User',
    },
    phone: String,
    skills: [String],
    education: [{
        degree: String,
        institution: String,
        year: String
    }],
    experience: [{
        title: String,
        company: String,
        duration: String
    }],
    resumeUrl: String,
    bio: String,
    // Campus placement fields
    batch: String,          // e.g. "2024", "2025"
    cgpa: Number,           // e.g. 8.5
    branch: String,         // e.g. "CSE", "ECE", "ME"
    collegeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'CollegeProfile',
    },
    placedStatus: {
        type: String,
        enum: ['unplaced', 'placed', 'opted-out'],
        default: 'unplaced',
    },
}, { timestamps: true });

module.exports = mongoose.model('StudentProfile', studentProfileSchema);
