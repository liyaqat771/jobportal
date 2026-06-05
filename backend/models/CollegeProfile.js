const mongoose = require('mongoose');

const collegeProfileSchema = mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User',
        unique: true,
    },
    collegeName: {
        type: String,
        required: [true, 'Please add a college name'],
    },
    university: {
        type: String,
        required: [true, 'Please add a university name'],
    },
    location: String,
    website: String,
    establishedYear: Number,
    logoUrl: {
        type: String,
        default: '/uploads/default-college.png',
    },
    description: String,
    isApproved: {
        type: Boolean,
        default: false,
    },
}, { timestamps: true });

module.exports = mongoose.model('CollegeProfile', collegeProfileSchema);
