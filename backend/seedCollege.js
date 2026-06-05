/**
 * seedCollege.js — Populate sample college admin, students with placement data, and campus drives
 * Run: node seedCollege.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');

const User = require('./models/User');
const CollegeProfile = require('./models/CollegeProfile');
const StudentProfile = require('./models/StudentProfile');
const CompanyProfile = require('./models/CompanyProfile');
const CampusDrive = require('./models/CampusDrive');

const BRANCHES = ['CSE', 'ECE', 'EEE', 'ME', 'CE', 'IT'];
const BATCHES = ['2024', '2025', '2026'];

const STUDENT_NAMES = [
    'Aarav Sharma', 'Priya Patel', 'Rohan Mehta', 'Sneha Gupta', 'Vikram Singh',
    'Ananya Reddy', 'Arjun Nair', 'Divya Joshi', 'Karan Verma', 'Meera Iyer',
    'Rahul Khanna', 'Pooja Desai', 'Aditya Kumar', 'Neha Saxena', 'Siddharth Roy',
    'Ishita Bhat', 'Amit Pandey', 'Kavya Menon', 'Nikhil Chauhan', 'Riya Kapoor',
    'Varun Tiwari', 'Shreya Mishra', 'Gaurav Yadav', 'Tanvi Agarwal', 'Harsh Chopra',
];

async function seed() {
    await connectDB();

    console.log('🏫 Seeding College Data...\n');

    // 1. Create college admin user
    let collegeUser = await User.findOne({ email: 'college@hirehub.com' });
    if (!collegeUser) {
        collegeUser = await User.create({
            name: 'MIT Placement Cell',
            email: 'college@hirehub.com',
            password: 'password123',
            role: 'college_admin',
        });
        console.log('✅ College admin user created: college@hirehub.com / password123');
    } else {
        console.log('ℹ️  College admin user already exists');
    }

    // 2. Create college profile
    let collegeProfile = await CollegeProfile.findOne({ userId: collegeUser._id });
    if (!collegeProfile) {
        collegeProfile = await CollegeProfile.create({
            userId: collegeUser._id,
            collegeName: 'MIT College of Engineering',
            university: 'Savitribai Phule Pune University',
            location: 'Pune, Maharashtra',
            website: 'https://mitcoe.edu.in',
            establishedYear: 1983,
            description: 'One of the premier engineering colleges in Pune with strong placement records.',
            isApproved: true,
        });
        console.log('✅ College profile created');
    } else {
        console.log('ℹ️  College profile already exists');
    }

    // 3. Create students with placement data
    let createdCount = 0;
    for (let i = 0; i < STUDENT_NAMES.length; i++) {
        const name = STUDENT_NAMES[i];
        const emailName = name.toLowerCase().replace(/\s/g, '.') + '@mitcoe.edu.in';

        let studentUser = await User.findOne({ email: emailName });
        if (!studentUser) {
            studentUser = await User.create({
                name,
                email: emailName,
                password: 'password123',
                role: 'student',
            });
        }

        // Check if profile exists
        let profile = await StudentProfile.findOne({ userId: studentUser._id });
        if (!profile) {
            const batch = BATCHES[i % BATCHES.length];
            const branch = BRANCHES[i % BRANCHES.length];
            const cgpa = parseFloat((6.0 + Math.random() * 4.0).toFixed(1)); // 6.0 to 10.0
            const statuses = ['unplaced', 'unplaced', 'unplaced', 'placed', 'opted-out'];
            const placedStatus = statuses[i % statuses.length];

            profile = await StudentProfile.create({
                userId: studentUser._id,
                phone: `98${String(Math.floor(Math.random() * 100000000)).padStart(8, '0')}`,
                skills: ['JavaScript', 'Python', 'Java', 'C++', 'React'].slice(0, 2 + (i % 4)),
                education: [{
                    degree: 'B.Tech',
                    institution: 'MIT College of Engineering',
                    year: batch,
                }],
                bio: `${branch} student passionate about technology and innovation.`,
                batch,
                branch,
                cgpa,
                collegeId: collegeProfile._id,
                placedStatus,
            });
            createdCount++;
        }
    }
    console.log(`✅ ${createdCount} student profiles created/updated with placement data`);

    // 4. Create sample campus drives
    const companies = await CompanyProfile.find({ isApproved: true }).limit(5);
    const companyIds = companies.map(c => c._id);

    const existingDrives = await CampusDrive.countDocuments({ collegeId: collegeProfile._id });
    if (existingDrives === 0) {
        const drives = [
            {
                title: 'TCS Campus Recruitment Drive 2024',
                description: 'TCS NQT-based recruitment for engineering graduates. Roles: System Engineer, Digital.',
                driveDate: new Date('2026-04-15'),
                companies: companyIds.slice(0, 2),
                eligibility: { minCGPA: 6.0, branches: ['CSE', 'ECE', 'IT'], batches: ['2024'] },
                status: 'upcoming',
            },
            {
                title: 'Infosys InfyTQ Power Programmer Hiring',
                description: 'Hiring for Power Programmer role through InfyTQ platform certification.',
                driveDate: new Date('2026-03-20'),
                companies: companyIds.slice(1, 3),
                eligibility: { minCGPA: 7.5, branches: ['CSE', 'IT'], batches: ['2024', '2025'] },
                status: 'ongoing',
            },
            {
                title: 'Wipro Elite NLTH 2024',
                description: 'National Level Talent Hunt for fresh engineering graduates.',
                driveDate: new Date('2025-12-10'),
                companies: companyIds.slice(2, 5),
                eligibility: { minCGPA: 6.5, branches: ['CSE', 'ECE', 'EEE', 'ME', 'CE', 'IT'], batches: ['2024'] },
                status: 'completed',
            },
        ];

        for (const d of drives) {
            await CampusDrive.create({
                ...d,
                collegeId: collegeProfile._id,
                createdBy: collegeUser._id,
            });
        }
        console.log('✅ 3 sample campus drives created');
    } else {
        console.log('ℹ️  Campus drives already exist');
    }

    console.log('\n🎉 College seed complete!');
    console.log('   Login: college@hirehub.com / password123\n');

    process.exit(0);
}

seed().catch(err => {
    console.error('Seed error:', err);
    process.exit(1);
});
