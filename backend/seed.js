const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Lead = require('./models/Lead');
const User = require('./models/User');
const MasterTemplate = require('./models/MasterTemplate');

dotenv.config();

const DEFAULT_MASTER_TEMPLATES = [
  {
    projectType: 'Website',
    description: 'Standard 5-stage delivery workflow for client websites.',
    stages: [
      { title: 'Requirement & Content Collection' },
      { title: 'Domain & Hosting Setup' },
      { title: 'UI/UX Design Approval' },
      { title: 'Development & Integration' },
      { title: 'Testing & Final Launch' },
    ],
  },
  {
    projectType: 'Mobile Application',
    description: 'End-to-end iOS & Android mobile app delivery workflow.',
    stages: [
      { title: 'Requirement & Feature Specification' },
      { title: 'UI/UX Wireframes & Prototype Approval' },
      { title: 'Frontend & API Integration' },
      { title: 'Device Testing & QA' },
      { title: 'App Store & Play Store Deployment' },
    ],
  },
];

const DEFAULT_DEMO_USERS = [
  {
    employeeId: 'EMP-101',
    name: 'Prajyot Sutar',
    firstName: 'Prajyot',
    lastName: 'Sutar',
    email: 'admin@stravedatech.com',
    phone: '9876543210',
    password: 'password123',
    role: 'Owner',
    designation: 'Founder & Admin',
    department: 'Management',
    status: 'Active',
    pagePermissions: [
      'overview',
      'leads',
      'clients',
      'followups',
      'analytics',
      'master',
      'team',
    ],
    stagePermissions: {
      Website: [
        'Requirement & Content Collection',
        'Domain & Hosting Setup',
        'UI/UX Design Approval',
        'Development & Integration',
        'Testing & Final Launch',
      ],
      'Mobile Application': [
        'Requirement & Feature Specification',
        'UI/UX Wireframes & Prototype Approval',
        'Frontend & API Integration',
        'Device Testing & QA',
        'App Store & Play Store Deployment',
      ],
    },
  },
  {
    employeeId: 'EMP-102',
    name: 'Rahul Verma',
    firstName: 'Rahul',
    lastName: 'Verma',
    email: 'manager@stravedatech.com',
    phone: '9876543211',
    password: 'password123',
    role: 'Manager',
    designation: 'Project Manager',
    department: 'Manager',
    status: 'Active',
    pagePermissions: [
      'overview',
      'leads',
      'clients',
      'followups',
      'analytics',
      'master',
      'team',
    ],
    stagePermissions: {
      Website: [
        'Requirement & Content Collection',
        'Domain & Hosting Setup',
        'UI/UX Design Approval',
        'Development & Integration',
        'Testing & Final Launch',
      ],
      'Mobile Application': [
        'Requirement & Feature Specification',
        'UI/UX Wireframes & Prototype Approval',
        'Frontend & API Integration',
        'Device Testing & QA',
      ],
    },
  },
  {
    employeeId: 'EMP-103',
    name: 'Sneha Patil',
    firstName: 'Sneha',
    lastName: 'Patil',
    email: 'employee@stravedatech.com',
    phone: '9876543212',
    password: 'password123',
    role: 'Employee',
    designation: 'Sales Executive',
    department: 'Sales',
    status: 'Active',
    pagePermissions: ['overview', 'leads', 'clients', 'followups'],
    stagePermissions: {
      Website: ['Requirement & Content Collection', 'UI/UX Design Approval'],
      'Mobile Application': [
        'Requirement & Feature Specification',
        'UI/UX Wireframes & Prototype Approval',
      ],
    },
  },
];


const daysFromToday = (daysOffset) => {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + daysOffset);
  return date;
};


const getSampleLeads = () => [

  {
    fullName: 'Aarav Mehta',
    company: 'FinEdge Solutions',
    email: 'aarav.mehta@finedge.io',
    phone: '+91 98201 44510',
    source: 'Website',
    status: 'New',
    notes: 'Requested product demo for 25-seat sales team.',
    nextFollowUp: daysFromToday(0),
  },
  {
    fullName: 'Sophia Patel',
    company: 'CloudVantage',
    email: 'sophia.patel@cloudvantage.com',
    phone: '+1 415 890 2311',
    source: 'LinkedIn',
    status: 'Contacted',
    notes: 'Had intro call; sending pricing breakdown today.',
    nextFollowUp: daysFromToday(0),
  },
  {
    fullName: 'Liam OConnor',
    company: 'NorthStar Logistics',
    email: 'liam.oconnor@northstarlog.com',
    phone: '+44 7700 900412',
    source: 'Referral',
    status: 'Qualified',
    notes: 'Budget approved for Q1 rollout; technical review scheduled.',
    nextFollowUp: daysFromToday(0),
  },

  // 3 leads with nextFollowUp = 2 to 5 days ago and active statuses (Overdue)
  {
    fullName: 'Priya Sharma',
    company: 'BrightHealth Labs',
    email: 'priya.sharma@brighthealth.in',
    phone: '+91 98112 77890',
    source: 'Cold Call',
    status: 'New',
    notes: 'Left voicemail; needs follow-up call.',
    nextFollowUp: daysFromToday(-2),
  },
  {
    fullName: 'Marcus Johnson',
    company: 'Apex Manufacturing',
    email: 'marcus.j@apexmfg.com',
    phone: '+1 312 555 0194',
    source: 'Website',
    status: 'Contacted',
    notes: 'Asked for SOC2 compliance documentation.',
    nextFollowUp: daysFromToday(-4),
  },
  {
    fullName: 'Elena Rostova',
    company: 'Kinetix AI',
    email: 'elena@kinetix.ai',
    phone: '+1 650 555 0148',
    source: 'LinkedIn',
    status: 'Qualified',
    notes: 'Waiting on legal redlines for MSA.',
    nextFollowUp: daysFromToday(-5),
  },

  // 2 leads with past nextFollowUp (3 and 6 days ago) and Converted/Lost statuses (NOT overdue)
  {
    fullName: 'Daniel Kim',
    company: 'Veloce Commerce',
    email: 'daniel.kim@velocecommerce.com',
    phone: '+1 206 555 0172',
    source: 'Referral',
    status: 'Converted',
    projectType: 'Mobile Application',
    notes: 'Signed annual enterprise agreement for mobile app.',
    nextFollowUp: daysFromToday(-3),
    tasks: [
      { title: 'Requirement & Feature Specification', completed: true },
      { title: 'UI/UX Wireframes & Prototype Approval', completed: true },
      { title: 'Frontend & API Integration', completed: false },
      { title: 'Device Testing & QA', completed: false },
      { title: 'App Store & Play Store Deployment', completed: false },
    ],
  },
  {
    fullName: 'Hannah Brooks',
    company: 'GreenLeaf Retail',
    email: 'hannah.brooks@greenleaf.co',
    phone: '+1 512 555 0133',
    source: 'Other',
    status: 'Lost',
    notes: 'Selected an internal legacy tool for this year.',
    nextFollowUp: daysFromToday(-6),
  },

  // 7 leads with future follow-up dates or null
  {
    fullName: 'Rohan Kulkarni',
    company: 'StrataPay',
    email: 'rohan.k@stratapay.in',
    phone: '+91 99001 33421',
    source: 'Website',
    status: 'New',
    notes: 'Downloaded CRM comparison whitepaper.',
    nextFollowUp: daysFromToday(2),
  },
  {
    fullName: 'Claire Dubois',
    company: 'Lumiere Media',
    email: 'claire.dubois@lumieremedia.fr',
    phone: '+33 6 12 34 56 78',
    source: 'LinkedIn',
    status: 'Contacted',
    notes: 'Scheduled discovery call for next week.',
    nextFollowUp: daysFromToday(5),
  },
  {
    fullName: 'Vikram Nair',
    company: 'Indus Robotics',
    email: 'vikram.nair@indusrobotics.com',
    phone: '+91 98450 61234',
    source: 'Cold Call',
    status: 'Qualified',
    notes: 'Pilot deployment starts next month.',
    nextFollowUp: daysFromToday(7),
  },
  {
    fullName: 'Olivia Martinez',
    company: 'Solstice Energy',
    email: 'olivia.m@solsticeenergy.com',
    phone: '+1 713 555 0189',
    source: 'Referral',
    status: 'New',
    notes: 'Referred by Daniel Kim at Veloce Commerce.',
    nextFollowUp: daysFromToday(10),
  },
  {
    fullName: 'Noah Takahashi',
    company: 'Zenith FinTech',
    email: 'noah.t@zenithfintech.jp',
    phone: '+81 90 1234 5678',
    source: 'Website',
    status: 'Converted',
    notes: 'Website delivery in progress (3 of 5 milestones completed).',
    nextFollowUp: null,
    tasks: [
      { title: 'Requirement & Content Collection', completed: true },
      { title: 'Domain & Hosting Setup', completed: true },
      { title: 'UI/UX Design Approval', completed: true },
      { title: 'Development & Integration', completed: false },
      { title: 'Testing & Final Launch', completed: false },
    ],
  },
  {
    fullName: 'Ananya Verma',
    company: 'Pulse Analytics',
    email: 'ananya.verma@pulseanalytics.io',
    phone: '+91 97654 22109',
    source: 'Website',
    status: 'Lost',
    notes: 'Project postponed indefinitely.',
    nextFollowUp: null,
  },
  {
    fullName: 'Ethan Wright',
    company: 'Harborline Ventures',
    email: 'ethan.wright@harborline.vc',
    phone: '+1 212 555 0165',
    source: 'LinkedIn',
    status: 'Contacted',
    notes: 'Interested in portfolio-wide licensing.',
    nextFollowUp: null,
  },
];

/**
 * Seed sample leads and default demo user only when their collections are empty.
 */
const seedIfEmpty = async () => {
  const leadCount = await Lead.countDocuments();
  if (leadCount === 0) {
    const sampleLeads = getSampleLeads();
    await Lead.insertMany(sampleLeads);
    console.log(`Auto-seeded ${sampleLeads.length} sample leads`);
  }

  for (const demoUser of DEFAULT_DEMO_USERS) {
    const exists = await User.findOne({ email: demoUser.email });
    if (!exists) {
      await User.create(demoUser);
      console.log(`Auto-seeded demo user: ${demoUser.email} (${demoUser.role})`);
    } else if (!exists.employeeId) {
      exists.employeeId = demoUser.employeeId;
      exists.firstName = demoUser.firstName;
      exists.lastName = demoUser.lastName;
      exists.phone = demoUser.phone;
      exists.designation = demoUser.designation;
      exists.department = demoUser.department;
      exists.pagePermissions = demoUser.pagePermissions;
      exists.stagePermissions = demoUser.stagePermissions;
      await exists.save();
    }
  }

  for (const tmpl of DEFAULT_MASTER_TEMPLATES) {
    const exists = await MasterTemplate.findOne({ projectType: tmpl.projectType });
    if (!exists) {
      await MasterTemplate.create(tmpl);
      console.log(`Auto-seeded Master Template: ${tmpl.projectType}`);
    }
  }
};

/**
 * Reset and seed the Lead and User collections when executed directly via `npm run seed`.
 */
const runSeed = async () => {
  try {
    await connectDB();
    await Lead.deleteMany({});
    const sampleLeads = getSampleLeads();
    await Lead.insertMany(sampleLeads);
    console.log(`Seeded ${sampleLeads.length} sample leads successfully`);

    await User.deleteMany({});
    for (const demoUser of DEFAULT_DEMO_USERS) {
      await User.create(demoUser);
    }
    console.log(`Seeded ${DEFAULT_DEMO_USERS.length} demo users (Admin, Manager, Employee) successfully`);

    await MasterTemplate.deleteMany({});
    await MasterTemplate.insertMany(DEFAULT_MASTER_TEMPLATES);
    console.log(`Seeded ${DEFAULT_MASTER_TEMPLATES.length} master project templates successfully`);

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error(`Seeding error: ${error.message}`);
    process.exit(1);
  }
};

if (require.main === module) {
  runSeed();
}

module.exports = { getSampleLeads, seedIfEmpty };

