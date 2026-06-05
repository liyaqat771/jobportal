const mongoose = require('mongoose');
mongoose.connect('mongodb://localhost:27017/hirehub').then(async () => {
    const Job = require('./models/Job');
    const result = await Job.updateMany({}, {
        $set: {
            status: 'active',
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        }
    });
    console.log('Updated jobs:', result.modifiedCount);
    process.exit(0);
}).catch(err => {
    console.error(err);
    process.exit(1);
});
