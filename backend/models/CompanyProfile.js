const mongoose = require('mongoose');

const companyProfileSchema = mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User',
    },
    companyName: {
        type: String,
        required: true,
    },
    industry: {
        type: String,
        required: true,
    },
    website: String,
    logoUrl: {
        type: String,
        default: '/uploads/default-logo.png'
    },
    description: String,
    location: String,
    isApproved: {
        type: Boolean,
        default: false, // Admins approve companies
    }
}, { timestamps: true });

module.exports = mongoose.model('CompanyProfile', companyProfileSchema);
