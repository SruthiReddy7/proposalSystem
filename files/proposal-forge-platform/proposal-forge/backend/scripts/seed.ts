import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI!);
  console.log('✅ Connected to MongoDB');

  // Dynamic imports to avoid circular deps
  const { User } = await import('../src/models/User.model');
  const { Organization } = await import('../src/models/Organization.model');
  const { Project } = await import('../src/models/Project.model');

  // Clear existing data
  await Promise.all([
    User.deleteMany({}),
    Organization.deleteMany({}),
    Project.deleteMany({}),
  ]);
  console.log('🗑️  Cleared existing seed data');

  // Create demo organization
  const org = await Organization.create({
    name: 'ProposalForge Demo',
    slug: 'proposalforge-demo',
    plan: 'enterprise',
    settings: {
      maxUsers: 50,
      maxProposalsPerMonth: 200,
      allowedTemplates: ['accenture', 'mckinsey', 'tcs'],
      customBranding: true,
      apiAccess: true,
    },
    usage: { proposalsThisMonth: 12, totalProposals: 47, lastResetAt: new Date() },
    isActive: true,
  });
  console.log(`✅ Organization created: ${org.name}`);

  // Create users
  const hashedPw = await bcrypt.hash('Demo1234!', 12);

  const users = await User.insertMany([
    {
      firstName: 'Arjun',
      lastName: 'Sharma',
      email: 'demo@proposalforge.ai',
      password: hashedPw,
      role: 'org_admin',
      organizationId: org._id,
      isActive: true,
      isEmailVerified: true,
      preferences: { defaultTemplate: 'accenture', timezone: 'Asia/Kolkata', notifications: true },
    },
    {
      firstName: 'Priya',
      lastName: 'Nair',
      email: 'architect@proposalforge.ai',
      password: hashedPw,
      role: 'solution_architect',
      organizationId: org._id,
      isActive: true,
      isEmailVerified: true,
      preferences: { defaultTemplate: 'tcs', timezone: 'Asia/Kolkata', notifications: true },
    },
    {
      firstName: 'Rahul',
      lastName: 'Verma',
      email: 'analyst@proposalforge.ai',
      password: hashedPw,
      role: 'business_analyst',
      organizationId: org._id,
      isActive: true,
      isEmailVerified: true,
      preferences: { defaultTemplate: 'mckinsey', timezone: 'Asia/Kolkata', notifications: false },
    },
  ]);
  console.log(`✅ ${users.length} users created`);

  // Create sample projects
  const sampleProjects = [
    {
      name: 'Digital Banking Transformation',
      clientName: 'Axis Bank',
      documentType: 'rfp',
      industry: 'banking_financial',
      status: 'approved',
      proposalTemplate: 'accenture',
      proposalScore: 92,
      organizationId: org._id,
      createdBy: users[0]._id,
      budgetRange: { min: 1000000, max: 5000000, currency: 'USD' },
      targetTimeline: '24 months',
      tags: ['banking', 'AI', 'digital-transformation'],
    },
    {
      name: 'AI Platform for Insurance',
      clientName: 'HDFC Life',
      documentType: 'rfi',
      industry: 'banking_financial',
      status: 'review',
      proposalTemplate: 'mckinsey',
      proposalScore: 87,
      organizationId: org._id,
      createdBy: users[1]._id,
      budgetRange: { min: 500000, max: 1000000, currency: 'USD' },
      targetTimeline: '12 months',
      tags: ['insurance', 'ML', 'automation'],
    },
    {
      name: 'ERP Cloud Migration',
      clientName: 'Tata Motors',
      documentType: 'tender',
      industry: 'manufacturing',
      status: 'processing',
      proposalTemplate: 'tcs',
      organizationId: org._id,
      createdBy: users[0]._id,
      budgetRange: { min: 2000000, max: 10000000, currency: 'USD' },
      targetTimeline: '18 months',
      tags: ['ERP', 'cloud', 'SAP'],
    },
    {
      name: 'Customer Data Platform',
      clientName: 'Reliance Jio',
      documentType: 'rfp',
      industry: 'telecom_media',
      status: 'draft',
      proposalTemplate: 'accenture',
      organizationId: org._id,
      createdBy: users[2]._id,
      budgetRange: { min: 5000000, max: 20000000, currency: 'USD' },
      targetTimeline: '24 months',
      tags: ['CDP', 'analytics', 'telecom'],
    },
  ];

  const projects = await Project.insertMany(sampleProjects);
  console.log(`✅ ${projects.length} sample projects created`);

  console.log('\n🎉 Seed complete!\n');
  console.log('Demo credentials:');
  console.log('  Admin:    demo@proposalforge.ai / Demo1234!');
  console.log('  Architect: architect@proposalforge.ai / Demo1234!');
  console.log('  Analyst:  analyst@proposalforge.ai / Demo1234!\n');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
