import mongoose, { Schema, Document, Types } from 'mongoose';

export type PlanType = 'starter' | 'professional' | 'enterprise';

export interface IOrganization extends Document {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  domain?: string;
  logo?: string;
  plan: PlanType;
  settings: {
    maxUsers: number;
    maxProposalsPerMonth: number;
    allowedTemplates: string[];
    customBranding: boolean;
    apiAccess: boolean;
  };
  usage: {
    proposalsThisMonth: number;
    totalProposals: number;
    lastResetAt: Date;
  };
  billing: {
    customerId?: string;
    subscriptionId?: string;
    currentPeriodEnd?: Date;
  };
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const OrganizationSchema = new Schema<IOrganization>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    domain: { type: String, lowercase: true },
    logo: { type: String },
    plan: { type: String, enum: ['starter', 'professional', 'enterprise'], default: 'starter' },
    settings: {
      maxUsers: { type: Number, default: 5 },
      maxProposalsPerMonth: { type: Number, default: 10 },
      allowedTemplates: [{ type: String }],
      customBranding: { type: Boolean, default: false },
      apiAccess: { type: Boolean, default: false },
    },
    usage: {
      proposalsThisMonth: { type: Number, default: 0 },
      totalProposals: { type: Number, default: 0 },
      lastResetAt: { type: Date, default: Date.now },
    },
    billing: {
      customerId: { type: String },
      subscriptionId: { type: String },
      currentPeriodEnd: { type: Date },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Organization = mongoose.model<IOrganization>('Organization', OrganizationSchema);
