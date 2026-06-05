const mongoose = require('mongoose');

const JOB_EXPIRY_DAYS = 30;

const jobSchema = mongoose.Schema({
    companyId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User',
    },
    title: {
        type: String,
        required: true,
    },
    description: {
        type: String,
        required: true,
    },
    requirements: [String],
    salary: String,
    location: {
        type: String,
        required: true,
    },
    category: {
        type: String,
        enum: ['Technology', 'Business & Finance', 'Design & Creative', 'Marketing', 'Engineering', 'Education', 'Healthcare', 'Government'],
        required: true,
    },
    type: {
        type: String,
        enum: ['Full-time', 'Part-time', 'Internship', 'Remote'],
        required: true,
    },
    deadline: Date,
    status: {
        type: String,
        enum: ['active', 'expired', 'archived'],
        default: 'active',
    },
    expiresAt: {
        type: Date,
    },
}, { timestamps: true });

// Virtual for backward compatibility with isActive
jobSchema.virtual('isActive').get(function () {
    return this.status === 'active';
});

// Ensure virtuals are included in JSON/Object output
jobSchema.set('toJSON', { virtuals: true });
jobSchema.set('toObject', { virtuals: true });

// Pre-save hook: auto-set expiresAt if not already set
jobSchema.pre('save', function () {
    if (this.isNew && !this.expiresAt) {
        this.expiresAt = new Date(Date.now() + JOB_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
    }
});

// Static: expire all overdue active jobs
jobSchema.statics.expireOverdueJobs = async function () {
    const result = await this.updateMany(
        { status: 'active', expiresAt: { $lte: new Date() } },
        { $set: { status: 'expired' } }
    );
    return result.modifiedCount;
};

// Static constant for expiry days
jobSchema.statics.JOB_EXPIRY_DAYS = JOB_EXPIRY_DAYS;

module.exports = mongoose.model('Job', jobSchema);
