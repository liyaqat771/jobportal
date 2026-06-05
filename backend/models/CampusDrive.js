const mongoose = require('mongoose');

const campusDriveSchema = mongoose.Schema({
    collegeId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'CollegeProfile',
    },
    title: {
        type: String,
        required: [true, 'Please add a drive title'],
    },
    description: String,
    driveDate: {
        type: Date,
        required: [true, 'Please add a drive date'],
    },
    companies: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'CompanyProfile',
    }],
    eligibility: {
        minCGPA: {
            type: Number,
            default: 0,
        },
        branches: [String],
        batches: [String],
    },
    status: {
        type: String,
        enum: ['upcoming', 'ongoing', 'completed'],
        default: 'upcoming',
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User',
    },
}, { timestamps: true });

module.exports = mongoose.model('CampusDrive', campusDriveSchema);
