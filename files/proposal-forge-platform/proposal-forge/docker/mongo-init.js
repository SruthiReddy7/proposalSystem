// MongoDB initialization script
// Runs on first container startup

db = db.getSiblingDB('proposalforge');

// Create application user
db.createUser({
  user: 'pf_app',
  pwd: 'pf_app_secret_change_in_prod',
  roles: [{ role: 'readWrite', db: 'proposalforge' }],
});

// Create collections with validators
db.createCollection('users', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['email', 'firstName', 'lastName', 'role', 'organizationId'],
      properties: {
        email: { bsonType: 'string', pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$' },
        firstName: { bsonType: 'string', minLength: 1 },
        lastName: { bsonType: 'string', minLength: 1 },
        role: { enum: ['super_admin', 'org_admin', 'solution_architect', 'business_analyst', 'viewer'] },
      },
    },
  },
});

db.createCollection('organizations');
db.createCollection('projects');
db.createCollection('requirements');
db.createCollection('architectures');
db.createCollection('wbs');
db.createCollection('costestimates');
db.createCollection('risks');
db.createCollection('proposals');

// Indexes
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ organizationId: 1 });
db.organizations.createIndex({ slug: 1 }, { unique: true });
db.projects.createIndex({ organizationId: 1, status: 1 });
db.projects.createIndex({ createdAt: -1 });
db.projects.createIndex({ clientName: 'text', name: 'text' });
db.requirements.createIndex({ projectId: 1 });
db.architectures.createIndex({ projectId: 1 });
db.wbs.createIndex({ projectId: 1 });
db.costestimates.createIndex({ projectId: 1 });
db.risks.createIndex({ projectId: 1 });
db.proposals.createIndex({ projectId: 1, version: -1 });

// Seed demo organization and user
db.organizations.insertOne({
  _id: ObjectId('664f1a2b3c4d5e6f7a8b9c0d'),
  name: 'ProposalForge Demo Org',
  slug: 'demo-org',
  plan: 'enterprise',
  settings: {
    maxUsers: 50,
    maxProposalsPerMonth: 100,
    allowedTemplates: ['accenture', 'mckinsey', 'tcs'],
    customBranding: true,
    apiAccess: true,
  },
  usage: { proposalsThisMonth: 0, totalProposals: 0, lastResetAt: new Date() },
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
});

print('✅ ProposalForge database initialized successfully');
