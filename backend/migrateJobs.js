/**
 * Migration script: Add status and expiresAt to existing jobs.
 * Run once: node migrateJobs.js
 */
const mongoose = require('mongoose');
require('dotenv').config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/job-portal';
const JOB_EXPIRY_DAYS = 30;

async function migrate() {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');

    const db = mongoose.connection.db;
    const jobsCollection = db.collection('jobs');

    // Update jobs that don't have a status yet
    const result = await jobsCollection.updateMany(
        { status: { $exists: false } },
        [
            {
                $set: {
                    status: {
                        $cond: {
                            if: { $eq: ['$isActive', false] },
                            then: 'archived',
                            else: 'active'
                        }
                    },
                    expiresAt: {
                        $add: ['$createdAt', JOB_EXPIRY_DAYS * 24 * 60 * 60 * 1000]
                    }
                }
            }
        ]
    );

    console.log(`✅ Migrated ${result.modifiedCount} job(s) with status and expiresAt fields.`);

    await mongoose.disconnect();
    console.log('Done!');
}

migrate().catch(err => {
    console.error('Migration failed:', err);
    process.exit(1);
});
