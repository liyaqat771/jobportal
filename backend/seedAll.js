/**
 * seedAll.js — Populate HireHub with comprehensive, interconnected data
 * Run: node seedAll.js
 *
 * Creates: 10 companies, 80 jobs, 1 college + 40 students,
 *          30 applications, 5 campus drives, 1 admin
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');

const User = require('./models/User');
const CompanyProfile = require('./models/CompanyProfile');
const Job = require('./models/Job');
const CollegeProfile = require('./models/CollegeProfile');
const StudentProfile = require('./models/StudentProfile');
const Application = require('./models/Application');
const CampusDrive = require('./models/CampusDrive');

// ─── HELPERS ────────────────────────────────────────────────
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// ─── DATA DEFINITIONS ───────────────────────────────────────

const COMPANIES = [
    { name: 'Tata Consultancy Services', email: 'hr@tcs.com', industry: 'Technology', website: 'https://tcs.com', location: 'Mumbai, India', description: 'Leading global IT services, consulting and business solutions organization.' },
    { name: 'Infosys Limited', email: 'careers@infosys.com', industry: 'Technology', website: 'https://infosys.com', location: 'Bengaluru, India', description: 'Global leader in next-generation digital services and consulting.' },
    { name: 'Wipro Technologies', email: 'jobs@wipro.com', industry: 'Technology', website: 'https://wipro.com', location: 'Bengaluru, India', description: 'Leading technology services and consulting company.' },
    { name: 'HDFC Bank', email: 'recruit@hdfcbank.com', industry: 'Finance', website: 'https://hdfcbank.com', location: 'Mumbai, India', description: "India's leading private sector bank offering comprehensive banking services." },
    { name: 'Reliance Industries', email: 'hr@ril.com', industry: 'Energy & Conglomerate', website: 'https://ril.com', location: 'Mumbai, India', description: "India's largest private sector company with diversified business interests." },
    { name: 'Larsen & Toubro', email: 'careers@larsentoubro.com', industry: 'Engineering & Construction', website: 'https://larsentoubro.com', location: 'Mumbai, India', description: 'Indian multinational engaged in EPC projects, hi-tech manufacturing and services.' },
    { name: 'Apollo Hospitals', email: 'hr@apollohospitals.com', industry: 'Healthcare', website: 'https://apollohospitals.com', location: 'Chennai, India', description: "Asia's foremost integrated healthcare group." },
    { name: 'Deloitte India', email: 'recruit@deloitte.com', industry: 'Consulting', website: 'https://deloitte.com/in', location: 'Hyderabad, India', description: 'Global leader in audit, consulting, financial advisory, and tax services.' },
    { name: 'Byju\'s', email: 'jobs@byjus.com', industry: 'Education', website: 'https://byjus.com', location: 'Bengaluru, India', description: "India's largest ed-tech company offering personalized learning." },
    { name: 'Zomato', email: 'hiring@zomato.com', industry: 'Food & Technology', website: 'https://zomato.com', location: 'Gurugram, India', description: 'Leading food delivery and restaurant discovery platform.' },
];

const STUDENT_NAMES = [
    'Aarav Sharma', 'Priya Patel', 'Rohan Mehta', 'Sneha Gupta', 'Vikram Singh',
    'Ananya Reddy', 'Arjun Nair', 'Divya Joshi', 'Karan Verma', 'Meera Iyer',
    'Rahul Khanna', 'Pooja Desai', 'Aditya Kumar', 'Neha Saxena', 'Siddharth Roy',
    'Ishita Bhat', 'Amit Pandey', 'Kavya Menon', 'Nikhil Chauhan', 'Riya Kapoor',
    'Varun Tiwari', 'Shreya Mishra', 'Gaurav Yadav', 'Tanvi Agarwal', 'Harsh Chopra',
    'Deepika Rajan', 'Mohit Srivastava', 'Simran Kaur', 'Akash Dubey', 'Nandini Pillai',
    'Rajat Malhotra', 'Swati Kulkarni', 'Vishal Thakur', 'Anjali Nambiar', 'Pranav Hegde',
    'Megha Shetty', 'Suresh Babu', 'Lakshmi Venkat', 'Tushar Garg', 'Pallavi Deshpande',
];

const BRANCHES = ['CSE', 'ECE', 'EEE', 'ME', 'CE', 'IT'];
const BATCHES = ['2024', '2025', '2026'];
const SKILLS_POOL = [
    'JavaScript', 'Python', 'Java', 'C++', 'React', 'Node.js', 'SQL', 'MongoDB',
    'TypeScript', 'AWS', 'Docker', 'Git', 'Machine Learning', 'Data Structures',
    'HTML/CSS', 'Angular', 'Spring Boot', 'Kubernetes', 'REST APIs', 'GraphQL',
];

// ── JOB TEMPLATES (10 per category × 8 categories = 80) ───
function buildJobs(companyUsers) {
    const getCompanyId = () => pick(companyUsers)._id;

    return [
        // ── TECHNOLOGY (10) ──
        { title: 'Full Stack Developer', description: 'Build and maintain scalable web applications using modern JavaScript frameworks. Work on both frontend and backend systems.', requirements: ['React or Vue.js', 'Node.js and Express', 'SQL and NoSQL databases', '3+ years experience'], salary: '₹12,00,000 – ₹18,00,000', location: 'Bengaluru, India', category: 'Technology', type: 'Full-time', deadline: new Date('2026-06-30'), companyId: getCompanyId() },
        { title: 'Frontend Engineer (React)', description: 'Create delightful user interfaces with React and TypeScript. Translate Figma designs into pixel-perfect, accessible web experiences.', requirements: ['Strong React & TypeScript', 'CSS/SASS expertise', 'REST & GraphQL APIs', 'Unit testing'], salary: '₹10,00,000 – ₹15,00,000', location: 'Hyderabad, India', category: 'Technology', type: 'Full-time', deadline: new Date('2026-05-15'), companyId: getCompanyId() },
        { title: 'Data Science Intern', description: 'Assist the data science team with data cleaning, feature engineering, model training, and dashboard creation.', requirements: ['Python & Pandas', 'Basic ML knowledge', 'Statistics fundamentals', 'Currently enrolled in B.Tech/M.Tech'], salary: '₹25,000/month', location: 'Remote', category: 'Technology', type: 'Internship', deadline: new Date('2026-04-30'), companyId: getCompanyId() },
        { title: 'Cloud Solutions Architect', description: 'Design and implement cloud-native architectures on AWS, Azure, or GCP for enterprise clients.', requirements: ['AWS/Azure/GCP certification', 'Terraform', 'Kubernetes & Docker', '5+ years experience'], salary: '₹25,00,000 – ₹35,00,000', location: 'Mumbai, India', category: 'Technology', type: 'Full-time', deadline: new Date('2026-07-31'), companyId: getCompanyId() },
        { title: 'DevOps Engineer', description: 'Automate CI/CD pipelines, manage container orchestration, and ensure 99.9% uptime for production services.', requirements: ['CI/CD (Jenkins, GitHub Actions)', 'Docker & Kubernetes', 'Linux administration', 'Monitoring tools'], salary: '₹14,00,000 – ₹22,00,000', location: 'Pune, India', category: 'Technology', type: 'Full-time', deadline: new Date('2026-06-15'), companyId: getCompanyId() },
        { title: 'Mobile App Developer', description: 'Build cross-platform mobile applications using React Native or Flutter.', requirements: ['React Native or Flutter', 'iOS & Android ecosystems', 'RESTful API integration', '2+ years experience'], salary: '₹10,00,000 – ₹16,00,000', location: 'Delhi NCR, India', category: 'Technology', type: 'Full-time', deadline: new Date('2026-05-31'), companyId: getCompanyId() },
        { title: 'Cybersecurity Analyst', description: 'Protect digital assets by monitoring security events, conducting vulnerability assessments, and responding to incidents.', requirements: ['SIEM tools', 'Penetration testing', 'Network security', 'CEH or CISSP'], salary: '₹12,00,000 – ₹20,00,000', location: 'Chennai, India', category: 'Technology', type: 'Full-time', deadline: new Date('2026-08-15'), companyId: getCompanyId() },
        { title: 'Backend Developer (Python)', description: 'Develop robust RESTful APIs and microservices using Python, Django, and FastAPI.', requirements: ['Python (Django/FastAPI)', 'PostgreSQL', 'Redis & Celery', 'Docker'], salary: '₹11,00,000 – ₹17,00,000', location: 'Bengaluru, India', category: 'Technology', type: 'Full-time', deadline: new Date('2026-06-30'), companyId: getCompanyId() },
        { title: 'QA Automation Engineer', description: 'Design and execute automated test suites for web and mobile applications.', requirements: ['Selenium or Cypress', 'API testing', 'JavaScript or Java', 'Agile/Scrum'], salary: '₹8,00,000 – ₹14,00,000', location: 'Noida, India', category: 'Technology', type: 'Full-time', deadline: new Date('2026-05-20'), companyId: getCompanyId() },
        { title: 'AI/ML Research Intern', description: 'Work on cutting-edge projects in NLP and computer vision alongside our AI research team.', requirements: ['Python & PyTorch/TensorFlow', 'Linear algebra', 'NLP or CV exposure', 'Pursuing M.Tech/PhD'], salary: '₹30,000/month', location: 'Remote', category: 'Technology', type: 'Internship', deadline: new Date('2026-04-15'), companyId: getCompanyId() },

        // ── BUSINESS & FINANCE (10) ──
        { title: 'Financial Analyst', description: 'Analyse financial data, prepare budgeting models, and provide actionable insights for strategic decisions.', requirements: ['Advanced Excel', 'MBA Finance preferred', 'CFA Level 1+', 'Data visualisation'], salary: '₹8,00,000 – ₹14,00,000', location: 'Mumbai, India', category: 'Business & Finance', type: 'Full-time', deadline: new Date('2026-06-30'), companyId: getCompanyId() },
        { title: 'Business Development Executive', description: 'Identify growth opportunities, build strategic partnerships, and drive revenue targets.', requirements: ['B2B sales experience', 'CRM proficiency', 'Excellent communication', '2+ years in BD'], salary: '₹6,00,000 – ₹10,00,000', location: 'Delhi NCR, India', category: 'Business & Finance', type: 'Full-time', deadline: new Date('2026-05-31'), companyId: getCompanyId() },
        { title: 'Investment Banking Analyst', description: 'Support deal origination and execution for M&A, IPO, and private equity transactions.', requirements: ['DCF & comparable analysis', 'Financial modelling', 'Strong Excel skills', 'MBA/CA preferred'], salary: '₹15,00,000 – ₹25,00,000', location: 'Mumbai, India', category: 'Business & Finance', type: 'Full-time', deadline: new Date('2026-07-15'), companyId: getCompanyId() },
        { title: 'Management Consultant', description: 'Help clients solve complex business problems across strategy, operations, and digital transformation.', requirements: ['MBA from a top institute', 'Problem-solving frameworks', 'Data analysis', '3+ years consulting'], salary: '₹18,00,000 – ₹30,00,000', location: 'Bengaluru, India', category: 'Business & Finance', type: 'Full-time', deadline: new Date('2026-06-15'), companyId: getCompanyId() },
        { title: 'Chartered Accountant (Audit)', description: 'Conduct statutory and internal audits for enterprises. Prepare audit plans and ensure regulatory compliance.', requirements: ['Qualified CA', 'IndAS / IFRS knowledge', 'Tally & audit software', '2+ years experience'], salary: '₹9,00,000 – ₹15,00,000', location: 'Kolkata, India', category: 'Business & Finance', type: 'Full-time', deadline: new Date('2026-06-30'), companyId: getCompanyId() },
        { title: 'Risk Management Associate', description: 'Identify, assess, and mitigate financial and operational risks for banking operations.', requirements: ['Risk modelling', 'FRM certification', 'SQL for data analysis', 'Banking experience'], salary: '₹10,00,000 – ₹18,00,000', location: 'Mumbai, India', category: 'Business & Finance', type: 'Full-time', deadline: new Date('2026-07-31'), companyId: getCompanyId() },
        { title: 'Finance Intern', description: 'Assist with bookkeeping, invoice processing, expense tracking, and financial report preparation.', requirements: ['B.Com / BBA pursuing', 'Basic Excel & Tally', 'Numerical aptitude', 'Good communication'], salary: '₹15,000/month', location: 'Pune, India', category: 'Business & Finance', type: 'Internship', deadline: new Date('2026-05-15'), companyId: getCompanyId() },
        { title: 'Tax Consultant', description: 'Provide expert advice on direct and indirect taxation, GST compliance, and tax planning strategies.', requirements: ['CA / CMA qualified', 'GST & Income Tax expertise', 'E-filing proficiency', '3+ years in taxation'], salary: '₹8,00,000 – ₹14,00,000', location: 'Ahmedabad, India', category: 'Business & Finance', type: 'Full-time', deadline: new Date('2026-06-30'), companyId: getCompanyId() },
        { title: 'Equity Research Analyst', description: 'Conduct in-depth research on listed companies, build financial models, and publish investment recommendations.', requirements: ['CFA or MBA Finance', 'Financial modelling', 'Strong writing skills', '2+ years research'], salary: '₹12,00,000 – ₹20,00,000', location: 'Mumbai, India', category: 'Business & Finance', type: 'Full-time', deadline: new Date('2026-07-15'), companyId: getCompanyId() },
        { title: 'Operations Manager', description: 'Oversee daily business operations, optimise workflows, and drive process improvements.', requirements: ['MBA in Operations', 'Lean/Six Sigma', 'People management', '5+ years experience'], salary: '₹14,00,000 – ₹22,00,000', location: 'Chennai, India', category: 'Business & Finance', type: 'Full-time', deadline: new Date('2026-06-30'), companyId: getCompanyId() },

        // ── DESIGN & CREATIVE (10) ──
        { title: 'UI/UX Designer', description: 'Create intuitive and beautiful user experiences for web and mobile applications.', requirements: ['Figma & Sketch', 'User research', 'Wireframing & prototyping', '3+ years UI/UX'], salary: '₹10,00,000 – ₹16,00,000', location: 'Bengaluru, India', category: 'Design & Creative', type: 'Full-time', deadline: new Date('2026-06-30'), companyId: getCompanyId() },
        { title: 'Graphic Designer', description: 'Design compelling visual assets for marketing campaigns, social media, and brand collateral.', requirements: ['Adobe Creative Suite', 'Typography & colour theory', 'Creative portfolio', '2+ years experience'], salary: '₹5,00,000 – ₹9,00,000', location: 'Mumbai, India', category: 'Design & Creative', type: 'Full-time', deadline: new Date('2026-05-31'), companyId: getCompanyId() },
        { title: 'Motion Graphics Artist', description: 'Create engaging animated content for product demos, social media, and advertisements.', requirements: ['After Effects', 'Cinema 4D or Blender', 'Storyboarding', 'Creative portfolio'], salary: '₹7,00,000 – ₹12,00,000', location: 'Hyderabad, India', category: 'Design & Creative', type: 'Full-time', deadline: new Date('2026-06-15'), companyId: getCompanyId() },
        { title: 'Product Designer', description: 'Own the end-to-end design of digital products from concept to launch.', requirements: ['End-to-end product design', 'Design systems', 'Figma', '4+ years experience'], salary: '₹14,00,000 – ₹22,00,000', location: 'Bengaluru, India', category: 'Design & Creative', type: 'Full-time', deadline: new Date('2026-07-31'), companyId: getCompanyId() },
        { title: 'Design Intern', description: 'Assist with creating social media graphics, presentation decks, and UI mockups.', requirements: ['Figma basics', 'Adobe Illustrator', 'Currently enrolled in college', 'Creative mindset'], salary: '₹12,000/month', location: 'Remote', category: 'Design & Creative', type: 'Internship', deadline: new Date('2026-04-30'), companyId: getCompanyId() },
        { title: 'Brand Identity Designer', description: 'Develop comprehensive brand identities including logos, typography systems, and brand guidelines.', requirements: ['Logo design expertise', 'Brand strategy', 'Adobe Illustrator & InDesign', 'Strong portfolio'], salary: '₹8,00,000 – ₹14,00,000', location: 'Delhi NCR, India', category: 'Design & Creative', type: 'Full-time', deadline: new Date('2026-06-30'), companyId: getCompanyId() },
        { title: 'Video Editor', description: 'Edit and post-produce video content for YouTube, Instagram, and corporate presentations.', requirements: ['Premiere Pro & Final Cut', 'Colour grading', 'Sound editing', '2+ years editing'], salary: '₹4,50,000 – ₹8,00,000', location: 'Mumbai, India', category: 'Design & Creative', type: 'Part-time', deadline: new Date('2026-05-15'), companyId: getCompanyId() },
        { title: '3D Artist', description: 'Create photorealistic 3D renders for product visualisation and marketing materials.', requirements: ['Blender or 3ds Max', 'Texturing & lighting', 'Rendering tools', 'Portfolio required'], salary: '₹8,00,000 – ₹15,00,000', location: 'Pune, India', category: 'Design & Creative', type: 'Full-time', deadline: new Date('2026-07-15'), companyId: getCompanyId() },
        { title: 'Creative Director', description: 'Lead the creative vision for a growing design agency. Oversee all creative output and mentor designers.', requirements: ['10+ years experience', 'Team leadership', 'Client management', 'Award-winning portfolio'], salary: '₹25,00,000 – ₹40,00,000', location: 'Bengaluru, India', category: 'Design & Creative', type: 'Full-time', deadline: new Date('2026-08-31'), companyId: getCompanyId() },
        { title: 'Freelance Illustrator', description: 'Create custom illustrations for books, apps, and editorial content on a freelance basis.', requirements: ['Digital illustration', 'Character design', 'Various styles', 'Self-motivated'], salary: 'Project-based', location: 'Remote', category: 'Design & Creative', type: 'Remote', deadline: new Date('2026-12-31'), companyId: getCompanyId() },

        // ── MARKETING (10) ──
        { title: 'Digital Marketing Manager', description: 'Plan and execute multi-channel digital marketing campaigns across search, social, email, and display.', requirements: ['Google Ads & Meta Ads', 'Google Analytics 4', 'SEO/SEM expertise', '4+ years marketing'], salary: '₹12,00,000 – ₹18,00,000', location: 'Mumbai, India', category: 'Marketing', type: 'Full-time', deadline: new Date('2026-06-30'), companyId: getCompanyId() },
        { title: 'Content Marketing Specialist', description: 'Develop content strategies that drive organic traffic, engagement, and lead generation.', requirements: ['Excellent writing skills', 'SEO content optimisation', 'CMS experience', '2+ years'], salary: '₹6,00,000 – ₹10,00,000', location: 'Bengaluru, India', category: 'Marketing', type: 'Full-time', deadline: new Date('2026-05-31'), companyId: getCompanyId() },
        { title: 'Social Media Manager', description: 'Manage and grow brand presence across Instagram, LinkedIn, Twitter, and YouTube.', requirements: ['Social media management tools', 'Content creation', 'Analytics & reporting', '2+ years'], salary: '₹5,00,000 – ₹9,00,000', location: 'Delhi NCR, India', category: 'Marketing', type: 'Full-time', deadline: new Date('2026-05-15'), companyId: getCompanyId() },
        { title: 'SEO Specialist', description: 'Improve organic search rankings through technical SEO audits, keyword research, and link building.', requirements: ['Ahrefs or SEMrush', 'Technical SEO', 'Google Search Console', '2+ years'], salary: '₹5,00,000 – ₹10,00,000', location: 'Hyderabad, India', category: 'Marketing', type: 'Full-time', deadline: new Date('2026-06-15'), companyId: getCompanyId() },
        { title: 'Performance Marketing Analyst', description: 'Drive paid acquisition across Google, Facebook, and programmatic channels.', requirements: ['Paid media management', 'Data analysis', 'A/B testing', 'Google Ads certification'], salary: '₹8,00,000 – ₹14,00,000', location: 'Bengaluru, India', category: 'Marketing', type: 'Full-time', deadline: new Date('2026-07-15'), companyId: getCompanyId() },
        { title: 'Marketing Intern', description: 'Support the marketing team with campaign coordination, social media posting, and market research.', requirements: ['Strong communication', 'Basic design skills', 'Social media savvy', 'Currently pursuing degree'], salary: '₹10,000/month', location: 'Pune, India', category: 'Marketing', type: 'Internship', deadline: new Date('2026-04-30'), companyId: getCompanyId() },
        { title: 'Brand Marketing Manager', description: 'Lead brand strategy, positioning, and campaign development for a consumer brand.', requirements: ['Brand strategy', 'Consumer insights', 'Agency management', '5+ years marketing'], salary: '₹15,00,000 – ₹22,00,000', location: 'Mumbai, India', category: 'Marketing', type: 'Full-time', deadline: new Date('2026-07-31'), companyId: getCompanyId() },
        { title: 'Email Marketing Specialist', description: 'Design, execute, and optimise email marketing campaigns including drip sequences and newsletters.', requirements: ['Mailchimp or HubSpot', 'HTML email coding', 'Copywriting', '2+ years'], salary: '₹5,00,000 – ₹8,00,000', location: 'Chennai, India', category: 'Marketing', type: 'Full-time', deadline: new Date('2026-06-15'), companyId: getCompanyId() },
        { title: 'Influencer Marketing Coordinator', description: 'Identify and manage relationships with influencers and content creators to promote the brand.', requirements: ['Influencer outreach', 'Social media analytics', 'Negotiation skills', '1+ years'], salary: '₹4,50,000 – ₹7,00,000', location: 'Remote', category: 'Marketing', type: 'Remote', deadline: new Date('2026-06-30'), companyId: getCompanyId() },
        { title: 'Growth Marketing Lead', description: 'Own the entire growth funnel from acquisition to retention. Run rapid growth experiments.', requirements: ['Growth hacking mindset', 'Analytics tools', 'SQL basics', '4+ years in growth'], salary: '₹16,00,000 – ₹24,00,000', location: 'Bengaluru, India', category: 'Marketing', type: 'Full-time', deadline: new Date('2026-08-15'), companyId: getCompanyId() },

        // ── ENGINEERING (10) ──
        { title: 'Mechanical Design Engineer', description: 'Design mechanical components and assemblies using SolidWorks and AutoCAD. Perform FEA analysis.', requirements: ['SolidWorks proficiency', 'FEA / CFD analysis', 'GD&T knowledge', 'B.Tech Mechanical'], salary: '₹6,00,000 – ₹12,00,000', location: 'Pune, India', category: 'Engineering', type: 'Full-time', deadline: new Date('2026-06-30'), companyId: getCompanyId() },
        { title: 'Civil Site Engineer', description: 'Supervise construction activities on-site, ensure compliance with structural drawings and safety standards.', requirements: ['B.Tech Civil', 'AutoCAD & Revit', 'Site management', '2+ years'], salary: '₹5,00,000 – ₹9,00,000', location: 'Ahmedabad, India', category: 'Engineering', type: 'Full-time', deadline: new Date('2026-05-31'), companyId: getCompanyId() },
        { title: 'Electrical Engineer', description: 'Design, test, and maintain electrical systems for industrial automation projects.', requirements: ['PLC programming', 'Circuit design', 'SCADA systems', 'B.Tech Electrical'], salary: '₹6,00,000 – ₹11,00,000', location: 'Chennai, India', category: 'Engineering', type: 'Full-time', deadline: new Date('2026-06-15'), companyId: getCompanyId() },
        { title: 'Robotics Engineer', description: 'Develop robotic systems for manufacturing automation and warehouse logistics.', requirements: ['ROS', 'C++ and Python', 'Sensor integration', 'M.Tech preferred'], salary: '₹12,00,000 – ₹20,00,000', location: 'Bengaluru, India', category: 'Engineering', type: 'Full-time', deadline: new Date('2026-07-31'), companyId: getCompanyId() },
        { title: 'Environmental Engineer', description: 'Conduct environmental impact assessments and design waste treatment systems.', requirements: ['Environmental engineering degree', 'EIA methodology', 'Regulatory knowledge', '3+ years'], salary: '₹7,00,000 – ₹13,00,000', location: 'Hyderabad, India', category: 'Engineering', type: 'Full-time', deadline: new Date('2026-06-30'), companyId: getCompanyId() },
        { title: 'Structural Engineer', description: 'Perform structural analysis and design for residential, commercial, and infrastructure projects.', requirements: ['ETABS / STAAD Pro', 'Structural design codes', 'RCC & steel design', '3+ years'], salary: '₹8,00,000 – ₹15,00,000', location: 'Mumbai, India', category: 'Engineering', type: 'Full-time', deadline: new Date('2026-07-15'), companyId: getCompanyId() },
        { title: 'Engineering Intern (Mechanical)', description: 'Assist with CAD modelling, prototype testing, and technical documentation.', requirements: ['AutoCAD basics', 'Engineering fundamentals', 'Currently pursuing B.Tech', 'Team player'], salary: '₹15,000/month', location: 'Pune, India', category: 'Engineering', type: 'Internship', deadline: new Date('2026-04-30'), companyId: getCompanyId() },
        { title: 'VLSI Design Engineer', description: 'Design and verify digital circuits at RTL level using Verilog/VHDL.', requirements: ['Verilog / VHDL', 'Digital design', 'Synthesis tools', 'M.Tech in VLSI/Electronics'], salary: '₹10,00,000 – ₹18,00,000', location: 'Bengaluru, India', category: 'Engineering', type: 'Full-time', deadline: new Date('2026-06-30'), companyId: getCompanyId() },
        { title: 'Aerospace Engineer', description: 'Work on design and testing of aircraft components, propulsion systems, and satellite subsystems.', requirements: ['Aerospace degree', 'MATLAB & Simulink', 'CFD / FEA tools', '2+ years'], salary: '₹10,00,000 – ₹20,00,000', location: 'Hyderabad, India', category: 'Engineering', type: 'Full-time', deadline: new Date('2026-08-31'), companyId: getCompanyId() },
        { title: 'Quality Assurance Engineer', description: 'Ensure product quality through QC procedures, audits, and Six Sigma methodologies.', requirements: ['Six Sigma Green/Black Belt', 'Root cause analysis', 'ISO 9001', 'B.Tech any branch'], salary: '₹6,00,000 – ₹11,00,000', location: 'Noida, India', category: 'Engineering', type: 'Full-time', deadline: new Date('2026-06-15'), companyId: getCompanyId() },

        // ── EDUCATION (10) ──
        { title: 'Senior Mathematics Lecturer', description: 'Teach undergraduate and postgraduate mathematics courses at a reputed engineering college.', requirements: ['M.Sc/PhD Mathematics', 'Teaching experience (3+ years)', 'Published research', 'NET/SET qualified'], salary: '₹7,00,000 – ₹12,00,000', location: 'Bengaluru, India', category: 'Education', type: 'Full-time', deadline: new Date('2026-06-30'), companyId: getCompanyId() },
        { title: 'EdTech Content Developer', description: 'Create engaging educational content for online learning platforms.', requirements: ['Curriculum design', 'Strong writing', 'EdTech familiarity', 'Creative approach'], salary: '₹5,00,000 – ₹9,00,000', location: 'Remote', category: 'Education', type: 'Remote', deadline: new Date('2026-05-31'), companyId: getCompanyId() },
        { title: 'School Principal', description: 'Lead and manage a CBSE-affiliated school with focus on academic excellence and student welfare.', requirements: ['M.Ed or equivalent', '10+ years in education', 'Leadership', 'CBSE knowledge'], salary: '₹15,00,000 – ₹25,00,000', location: 'Delhi NCR, India', category: 'Education', type: 'Full-time', deadline: new Date('2026-07-15'), companyId: getCompanyId() },
        { title: 'Teaching Assistant (Physics)', description: 'Assist professors with lab sessions, grading, and tutoring undergraduate physics students.', requirements: ['M.Sc Physics (pursuing)', 'Strong conceptual knowledge', 'Communication skills'], salary: '₹12,000/month', location: 'Kolkata, India', category: 'Education', type: 'Part-time', deadline: new Date('2026-04-30'), companyId: getCompanyId() },
        { title: 'Corporate Trainer (Soft Skills)', description: 'Conduct soft skills training workshops covering communication, leadership, and teamwork.', requirements: ['Certified trainer', 'Corporate training experience', 'Facilitation skills', '3+ years'], salary: '₹8,00,000 – ₹14,00,000', location: 'Mumbai, India', category: 'Education', type: 'Full-time', deadline: new Date('2026-06-30'), companyId: getCompanyId() },
        { title: 'Online Tutor (English)', description: 'Teach English language skills to students from diverse backgrounds through an online platform.', requirements: ['English proficiency', 'TEFL/TESOL preferred', 'Online teaching experience'], salary: '₹400–₹800/hour', location: 'Remote', category: 'Education', type: 'Part-time', deadline: new Date('2026-12-31'), companyId: getCompanyId() },
        { title: 'Curriculum Designer (K-12)', description: 'Design age-appropriate curriculum aligned with NEP 2020 guidelines.', requirements: ['B.Ed/M.Ed', 'NEP 2020 understanding', 'Curriculum mapping', '3+ years'], salary: '₹6,00,000 – ₹10,00,000', location: 'Hyderabad, India', category: 'Education', type: 'Full-time', deadline: new Date('2026-06-15'), companyId: getCompanyId() },
        { title: 'Education Counsellor', description: 'Guide students on career paths, university admissions, and course selection.', requirements: ['Psychology/Counselling degree', 'Career guidance certification', 'Empathetic approach'], salary: '₹4,50,000 – ₹8,00,000', location: 'Chennai, India', category: 'Education', type: 'Full-time', deadline: new Date('2026-05-31'), companyId: getCompanyId() },
        { title: 'Education Technology Specialist', description: 'Implement and manage LMS, digital classrooms, and educational tools.', requirements: ['LMS administration', 'Digital classroom tools', 'Teacher training', 'Tech background'], salary: '₹7,00,000 – ₹12,00,000', location: 'Pune, India', category: 'Education', type: 'Full-time', deadline: new Date('2026-07-31'), companyId: getCompanyId() },
        { title: 'Instructional Designer Intern', description: 'Help design blended learning courses by creating storyboards and interactive e-learning modules.', requirements: ['Instructional design basics', 'PowerPoint / Canva', 'Writing skills', 'Education student'], salary: '₹10,000/month', location: 'Remote', category: 'Education', type: 'Internship', deadline: new Date('2026-04-30'), companyId: getCompanyId() },

        // ── HEALTHCARE (10) ──
        { title: 'Registered Nurse', description: 'Provide high-quality patient care in a multi-speciality hospital setting.', requirements: ['B.Sc Nursing', 'Nursing council registration', 'Clinical experience (2+ years)', 'BLS/ACLS'], salary: '₹4,00,000 – ₹7,00,000', location: 'Mumbai, India', category: 'Healthcare', type: 'Full-time', deadline: new Date('2026-06-30'), companyId: getCompanyId() },
        { title: 'Clinical Data Analyst', description: 'Analyse clinical trial data, generate statistical reports, and ensure data integrity.', requirements: ['SAS or R programming', 'Clinical trial knowledge', 'CDISC standards', '2+ years'], salary: '₹7,00,000 – ₹13,00,000', location: 'Hyderabad, India', category: 'Healthcare', type: 'Full-time', deadline: new Date('2026-06-15'), companyId: getCompanyId() },
        { title: 'Hospital Administrator', description: 'Manage daily hospital operations including staffing, budget, patient flow, and regulatory compliance.', requirements: ['MHA or MBA Healthcare', 'Hospital operations', 'Financial management', '5+ years'], salary: '₹12,00,000 – ₹20,00,000', location: 'Delhi NCR, India', category: 'Healthcare', type: 'Full-time', deadline: new Date('2026-07-31'), companyId: getCompanyId() },
        { title: 'Physiotherapist', description: 'Assess and treat patients with musculoskeletal injuries and chronic pain conditions.', requirements: ['BPT degree', 'Registration with council', 'Manual therapy skills', '1+ years'], salary: '₹4,00,000 – ₹7,00,000', location: 'Bengaluru, India', category: 'Healthcare', type: 'Full-time', deadline: new Date('2026-06-30'), companyId: getCompanyId() },
        { title: 'Medical Lab Technician', description: 'Conduct laboratory tests, prepare samples, and maintain medical equipment in a diagnostic lab.', requirements: ['DMLT or B.Sc MLT', 'Lab equipment handling', 'Attention to detail', '1+ years'], salary: '₹3,00,000 – ₹5,00,000', location: 'Pune, India', category: 'Healthcare', type: 'Full-time', deadline: new Date('2026-05-31'), companyId: getCompanyId() },
        { title: 'Healthcare IT Specialist', description: 'Implement and manage hospital information systems, EHR platforms, and telemedicine solutions.', requirements: ['Healthcare IT experience', 'EHR systems', 'HL7/FHIR standards', '3+ years'], salary: '₹10,00,000 – ₹16,00,000', location: 'Chennai, India', category: 'Healthcare', type: 'Full-time', deadline: new Date('2026-07-15'), companyId: getCompanyId() },
        { title: 'Pharmacist', description: 'Dispense medications, counsel patients on drug interactions, and manage pharmacy inventory.', requirements: ['B.Pharm or M.Pharm', 'Pharmacy council registration', 'Drug knowledge', '2+ years'], salary: '₹4,00,000 – ₹7,00,000', location: 'Kolkata, India', category: 'Healthcare', type: 'Full-time', deadline: new Date('2026-06-30'), companyId: getCompanyId() },
        { title: 'Medical Coding Specialist', description: 'Assign ICD-10 and CPT codes to diagnoses and procedures for billing accuracy.', requirements: ['CPC certification', 'ICD-10 & CPT knowledge', 'Attention to detail', '1+ years'], salary: '₹3,50,000 – ₹6,00,000', location: 'Remote', category: 'Healthcare', type: 'Remote', deadline: new Date('2026-06-15'), companyId: getCompanyId() },
        { title: 'Healthcare Consultant', description: 'Advise hospitals and clinics on operational efficiency, compliance, and patient experience improvement.', requirements: ['MBA Healthcare or MHA', 'Consulting experience', 'NABH knowledge', '5+ years'], salary: '₹15,00,000 – ₹25,00,000', location: 'Bengaluru, India', category: 'Healthcare', type: 'Full-time', deadline: new Date('2026-08-31'), companyId: getCompanyId() },
        { title: 'Nursing Intern', description: 'Assist registered nurses in patient care activities and gain clinical experience.', requirements: ['B.Sc Nursing (pursuing)', 'Basic clinical knowledge', 'Empathy', 'Willingness to learn'], salary: '₹8,000/month', location: 'Delhi NCR, India', category: 'Healthcare', type: 'Internship', deadline: new Date('2026-04-30'), companyId: getCompanyId() },

        // ── GOVERNMENT (10) ──
        { title: 'IAS Officer (UPSC)', description: 'Prestigious civil services position involving district administration, policy making, and governance.', requirements: ['UPSC CSE qualification', 'Bachelor\'s degree', 'Leadership skills', 'Public service orientation'], salary: '₹56,100 – ₹2,50,000/month', location: 'All India', category: 'Government', type: 'Full-time', deadline: new Date('2026-10-31'), companyId: getCompanyId() },
        { title: 'State Public Service Commission Officer', description: 'Administrative and executive roles in state government departments.', requirements: ['State PSC qualification', 'Bachelor\'s degree', 'Regional language proficiency'], salary: '₹44,900 – ₹1,42,400/month', location: 'Various States', category: 'Government', type: 'Full-time', deadline: new Date('2026-09-30'), companyId: getCompanyId() },
        { title: 'Bank Probationary Officer', description: 'Entry-level banking officer role involving branch operations, lending, and customer service.', requirements: ['IBPS PO qualification', 'Bachelor\'s degree', 'Computer literacy', 'Age 20-30'], salary: '₹36,000 – ₹63,840/month', location: 'Pan India', category: 'Government', type: 'Full-time', deadline: new Date('2026-06-30'), companyId: getCompanyId() },
        { title: 'SSC CGL - Tax Assistant', description: 'Tax assessment, audit, and enforcement roles in Income Tax and Central Excise departments.', requirements: ['SSC CGL qualification', 'Bachelor\'s degree', 'Numerical aptitude', 'Age 18-27'], salary: '₹25,500 – ₹81,100/month', location: 'All India', category: 'Government', type: 'Full-time', deadline: new Date('2026-07-15'), companyId: getCompanyId() },
        { title: 'Defence Officer (NDA)', description: 'Commissioned officer in the Indian Armed Forces — Army, Navy, or Air Force.', requirements: ['NDA examination', '10+2 qualification', 'Physical fitness', 'Age 16.5-19.5'], salary: '₹56,100 – ₹1,77,500/month', location: 'All India', category: 'Government', type: 'Full-time', deadline: new Date('2026-08-31'), companyId: getCompanyId() },
        { title: 'Railway Engineer (RRB)', description: 'Technical engineering roles in Indian Railways for maintenance, signalling, and construction.', requirements: ['RRB JE qualification', 'B.Tech/Diploma Engineering', 'Technical knowledge'], salary: '₹35,400 – ₹1,12,400/month', location: 'All India', category: 'Government', type: 'Full-time', deadline: new Date('2026-07-31'), companyId: getCompanyId() },
        { title: 'ISRO Scientist/Engineer', description: 'Research and development in space technology, satellite systems, and launch vehicles.', requirements: ['ISRO ICRB examination', 'B.Tech/M.Tech', 'GATE score preferred', 'Age up to 35'], salary: '₹56,100 – ₹2,08,700/month', location: 'Bengaluru / Thiruvananthapuram', category: 'Government', type: 'Full-time', deadline: new Date('2026-09-15'), companyId: getCompanyId() },
        { title: 'DRDO Research Fellow', description: 'Research fellowship in defence technology including radar systems, missiles, and materials science.', requirements: ['NET/GATE qualification', 'M.Sc/M.Tech', 'Research aptitude', 'Age up to 31'], salary: '₹31,000 – ₹35,000/month', location: 'Various Labs, India', category: 'Government', type: 'Full-time', deadline: new Date('2026-06-30'), companyId: getCompanyId() },
        { title: 'Government School Teacher (TGT)', description: 'Teaching position in government-run schools for secondary education.', requirements: ['B.Ed qualification', 'CTET/STET pass', 'Subject expertise', 'Age 21-35'], salary: '₹35,400 – ₹1,12,400/month', location: 'State-wise', category: 'Government', type: 'Full-time', deadline: new Date('2026-08-15'), companyId: getCompanyId() },
        { title: 'Municipal Corporation Officer', description: 'Urban planning, public health, and civic administration roles in municipal corporations.', requirements: ['Civil Services or State exam', 'Bachelor\'s degree', 'Administrative skills'], salary: '₹44,900 – ₹1,42,400/month', location: 'Metro Cities', category: 'Government', type: 'Full-time', deadline: new Date('2026-07-31'), companyId: getCompanyId() },
    ];
}

// ─── MAIN SEED FUNCTION ─────────────────────────────────────
async function seedAll() {
    await connectDB();
    console.log('\n🚀 HireHub Comprehensive Data Seed\n' + '═'.repeat(50));

    // ── 0. Clean existing seed data ──
    console.log('\n🧹 Cleaning existing data...');
    await Application.deleteMany({});
    await CampusDrive.deleteMany({});
    await Job.deleteMany({});
    await StudentProfile.deleteMany({});
    await CompanyProfile.deleteMany({});
    await CollegeProfile.deleteMany({});
    await User.deleteMany({ role: { $ne: 'admin' } }); // preserve admin
    console.log('   ✅ Cleaned all non-admin data');

    // ── 1. Admin user ──
    console.log('\n👤 Creating admin user...');
    let adminUser = await User.findOne({ email: 'admin@hirehub.com' });
    if (!adminUser) {
        adminUser = await User.create({
            name: 'Admin',
            email: 'admin@hirehub.com',
            password: 'admin123',
            role: 'admin',
        });
        console.log('   ✅ Admin created: admin@hirehub.com / admin123');
    } else {
        console.log('   ℹ️  Admin already exists');
    }

    // ── 2. Companies (10) ──
    console.log('\n🏢 Creating 10 companies...');
    const companyUsers = [];
    const companyProfiles = [];
    for (const c of COMPANIES) {
        const user = await User.create({
            name: c.name,
            email: c.email,
            password: 'password123',
            role: 'company',
        });
        const profile = await CompanyProfile.create({
            userId: user._id,
            companyName: c.name,
            industry: c.industry,
            website: c.website,
            location: c.location,
            description: c.description,
            isApproved: true,
        });
        companyUsers.push(user);
        companyProfiles.push(profile);
        console.log(`   ✅ ${c.name} (${c.email})`);
    }

    // ── 3. Jobs (80) ──
    console.log('\n💼 Creating 80 jobs across 8 categories...');
    const jobsData = buildJobs(companyUsers);
    const jobs = await Job.insertMany(jobsData);
    const categories = {};
    jobs.forEach(j => { categories[j.category] = (categories[j.category] || 0) + 1; });
    Object.entries(categories).forEach(([cat, count]) => {
        console.log(`   📂 ${cat}: ${count} jobs`);
    });

    // ── 4. College Admin + Profile ──
    console.log('\n🏫 Creating college admin & profile...');
    const collegeUser = await User.create({
        name: 'MIT Placement Cell',
        email: 'college@hirehub.com',
        password: 'password123',
        role: 'college_admin',
    });
    const collegeProfile = await CollegeProfile.create({
        userId: collegeUser._id,
        collegeName: 'MIT College of Engineering',
        university: 'Savitribai Phule Pune University',
        location: 'Pune, Maharashtra',
        website: 'https://mitcoe.edu.in',
        establishedYear: 1983,
        description: 'One of the premier engineering colleges in Pune with strong placement records.',
        isApproved: true,
    });
    console.log('   ✅ College: college@hirehub.com / password123');

    // ── 5. Students (40) ──
    console.log('\n🎓 Creating 40 students with placement data...');
    const studentUsers = [];
    const studentProfiles = [];
    // Placement status distribution: 15 placed, 20 unplaced, 5 opted-out
    const statusPattern = [
        'placed', 'unplaced', 'unplaced', 'placed', 'unplaced',
        'placed', 'unplaced', 'opted-out', 'unplaced', 'placed',
    ];

    for (let i = 0; i < STUDENT_NAMES.length; i++) {
        const name = STUDENT_NAMES[i];
        const emailName = name.toLowerCase().replace(/\s/g, '.') + '@mitcoe.edu.in';
        const batch = BATCHES[i % BATCHES.length];
        const branch = BRANCHES[i % BRANCHES.length];
        const cgpa = parseFloat((6.0 + Math.random() * 4.0).toFixed(1));
        const placedStatus = statusPattern[i % statusPattern.length];

        // Pick 3-6 random skills
        const numSkills = 3 + (i % 4);
        const skills = [...SKILLS_POOL].sort(() => 0.5 - Math.random()).slice(0, numSkills);

        const user = await User.create({
            name,
            email: emailName,
            password: 'password123',
            role: 'student',
        });

        const profile = await StudentProfile.create({
            userId: user._id,
            phone: `98${String(Math.floor(Math.random() * 100000000)).padStart(8, '0')}`,
            skills,
            education: [{
                degree: 'B.Tech',
                institution: 'MIT College of Engineering',
                year: batch,
            }],
            bio: `${branch} student at MIT College of Engineering, batch of ${batch}. Passionate about technology and innovation.`,
            batch,
            branch,
            cgpa,
            collegeId: collegeProfile._id,
            placedStatus,
        });

        studentUsers.push(user);
        studentProfiles.push(profile);
    }

    const placedCount = studentProfiles.filter(s => s.placedStatus === 'placed').length;
    const unplacedCount = studentProfiles.filter(s => s.placedStatus === 'unplaced').length;
    const optedOutCount = studentProfiles.filter(s => s.placedStatus === 'opted-out').length;
    console.log(`   ✅ 40 students created — ${placedCount} placed, ${unplacedCount} unplaced, ${optedOutCount} opted-out`);

    // ── 6. Applications (30) ──
    console.log('\n📝 Creating 30 job applications...');
    const applicationStatuses = ['applied', 'shortlisted', 'accepted', 'rejected'];
    const activeJobs = jobs.filter(j => j.status === 'active');
    let appCount = 0;

    for (let i = 0; i < 30; i++) {
        const student = studentUsers[i % studentUsers.length];
        const job = activeJobs[i % activeJobs.length];

        // Avoid duplicate applications
        const existing = await Application.findOne({ jobId: job._id, studentId: student._id });
        if (!existing) {
            await Application.create({
                jobId: job._id,
                studentId: student._id,
                coverLetter: `I am very interested in the ${job.title} position. My skills and education align well with this role. I am eager to contribute and grow with your team.`,
                status: applicationStatuses[i % applicationStatuses.length],
            });
            appCount++;
        }
    }
    console.log(`   ✅ ${appCount} applications created`);

    // ── 7. Campus Drives (5) ──
    console.log('\n📅 Creating 5 campus drives...');
    const driveData = [
        {
            title: 'TCS Campus Recruitment Drive 2026',
            description: 'TCS NQT-based recruitment for engineering graduates. Roles: System Engineer, Digital. Package: ₹3.6 – 7 LPA.',
            driveDate: new Date('2026-04-15'),
            companies: companyProfiles.slice(0, 3).map(c => c._id),
            eligibility: { minCGPA: 6.0, branches: ['CSE', 'ECE', 'IT'], batches: ['2026'] },
            status: 'upcoming',
        },
        {
            title: 'Infosys InfyTQ Power Programmer Hiring',
            description: 'Hiring for Power Programmer role through InfyTQ platform. Package: ₹6.5 – 9.5 LPA.',
            driveDate: new Date('2026-03-20'),
            companies: companyProfiles.slice(1, 4).map(c => c._id),
            eligibility: { minCGPA: 7.5, branches: ['CSE', 'IT'], batches: ['2026'] },
            status: 'ongoing',
        },
        {
            title: 'Wipro Elite NLTH 2026',
            description: 'National Level Talent Hunt for fresh engineering graduates. Package: ₹3.5 – 6.5 LPA.',
            driveDate: new Date('2025-12-10'),
            companies: companyProfiles.slice(2, 5).map(c => c._id),
            eligibility: { minCGPA: 6.5, branches: ['CSE', 'ECE', 'EEE', 'ME', 'CE', 'IT'], batches: ['2025', '2026'] },
            status: 'completed',
        },
        {
            title: 'Deloitte USI Analyst Hiring',
            description: 'Hiring for Business Analyst and Technology Analyst roles. Package: ₹7.5 – 11.5 LPA.',
            driveDate: new Date('2026-05-10'),
            companies: companyProfiles.slice(7, 9).map(c => c._id),
            eligibility: { minCGPA: 7.0, branches: ['CSE', 'IT', 'ECE'], batches: ['2026'] },
            status: 'upcoming',
        },
        {
            title: 'HDFC Bank Graduate Trainee Program',
            description: 'Fast-track management trainee program for top engineering and management graduates. Package: ₹6 – 8 LPA.',
            driveDate: new Date('2026-03-05'),
            companies: companyProfiles.slice(3, 5).map(c => c._id),
            eligibility: { minCGPA: 6.5, branches: ['CSE', 'ECE', 'ME', 'CE', 'IT'], batches: ['2025', '2026'] },
            status: 'ongoing',
        },
    ];

    for (const d of driveData) {
        await CampusDrive.create({
            ...d,
            collegeId: collegeProfile._id,
            createdBy: collegeUser._id,
        });
    }
    console.log('   ✅ 5 campus drives created (2 upcoming, 2 ongoing, 1 completed)');

    // ── SUMMARY ──
    console.log('\n' + '═'.repeat(50));
    console.log('🎉 SEED COMPLETE! Database populated with:');
    console.log('   • 10 Companies (all approved)');
    console.log(`   • ${jobs.length} Jobs (8 categories)`);
    console.log('   • 1 College (MIT College of Engineering)');
    console.log(`   • ${studentUsers.length} Students (${placedCount} placed, ${unplacedCount} unplaced, ${optedOutCount} opted-out)`);
    console.log(`   • ${appCount} Applications`);
    console.log('   • 5 Campus Drives');
    console.log('\n🔑 LOGIN CREDENTIALS:');
    console.log('   Admin:     admin@hirehub.com / admin123');
    console.log('   College:   college@hirehub.com / password123');
    console.log('   Company:   hr@tcs.com / password123  (any company)');
    console.log('   Student:   aarav.sharma@mitcoe.edu.in / password123  (any student)');
    console.log('═'.repeat(50) + '\n');

    process.exit(0);
}

seedAll().catch(err => {
    console.error('❌ Seed error:', err);
    process.exit(1);
});
