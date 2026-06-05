const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const CompanyProfile = require('./models/CompanyProfile');
const Job = require('./models/Job');
require('dotenv').config();

const seedCompanies = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/hirehub');
        console.log('MongoDB Connected...');

        await CompanyProfile.deleteMany({});
        await User.deleteMany({ role: 'company' });

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash('password123', salt);

        const users = [
            { name: 'Tech Solutions', email: 'hr@techsol.com', password: hashedPassword, role: 'company' },
            { name: 'FinTech Group', email: 'careers@fintech.group', password: hashedPassword, role: 'company' },
            { name: 'HealthPlus AI', email: 'hc@healthplus.ai', password: hashedPassword, role: 'company' }
        ];

        const profilesData = [
            { companyName: 'Tech Solutions', industry: 'Technology', website: 'https://techsol.com', location: 'Bengaluru', isApproved: true },
            { companyName: 'FinTech Group', industry: 'Finance', website: 'https://fintech.group', location: 'Mumbai', isApproved: true },
            { companyName: 'HealthPlus AI', industry: 'Healthcare', website: 'https://healthplus.ai', location: 'Delhi', isApproved: false }
        ];

        for (let i = 0; i < users.length; i++) {
            const createdUser = await User.create(users[i]);
            await CompanyProfile.create({ ...profilesData[i], userId: createdUser._id });
        }
        console.log('Companies imported!');
        process.exit();
    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
};

seedCompanies();
