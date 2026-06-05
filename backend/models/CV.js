const mongoose = require('mongoose');

const cvSchema = mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User',
        unique: true,
    },
    templateId: {
        type: String,
        default: 'classic',
        enum: ['classic', 'modern', 'creative'],
    },
    personalInfo: {
        fullName: { type: String, default: '' },
        email: { type: String, default: '' },
        phone: { type: String, default: '' },
        location: { type: String, default: '' },
        linkedIn: { type: String, default: '' },
        portfolio: { type: String, default: '' },
        summary: { type: String, default: '' },
    },
    education: [{
        degree: String,
        institution: String,
        year: String,
        gpa: String,
    }],
    experience: [{
        title: String,
        company: String,
        duration: String,
        description: String,
    }],
    skills: [String],
    projects: [{
        name: String,
        description: String,
        techStack: String,
        link: String,
    }],
    certifications: [{
        name: String,
        issuer: String,
        year: String,
    }],
}, { timestamps: true });

module.exports = mongoose.model('CV', cvSchema);
