import mongoose, { Schema, Document, Types } from 'mongoose';

export type ProjectStatus = 'draft' | 'processing' | 'review' | 'approved' | 'submitted' | 'won' | 'lost';
export type DocumentType = 'rfp' | 'rfi' | 'tender' | 'business_requirements' | 'sow' | 'other';
export type IndustryVertical =
  | 'banking_financial'
  | 'healthcare'
  | 'retail_ecommerce'
  | 'manufacturing'
  | 'telecom_media'
  | 'government'
  | 'education'
  | 'energy'
  | 'other';

export interface IAgentRun {
  agentName: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  startedAt?: Date;
  completedAt?: Date;
  durationMs?: number;
  tokensUsed?: number;
  outputSummary?: string;
  error?: string;
}

export interface IProject extends Document {
  _id: Types.ObjectId;
  name: string;
  clientName: string;
  clientContact?: {
    name: string;
    email: string;
    phone?: string;
  };
  organizationId: Types.ObjectId;
  createdBy: Types.ObjectId;
  assignedTo: Types.ObjectId[];
  documentType: DocumentType;
  industry: IndustryVertical;
  status: ProjectStatus;
  proposalTemplate: string;
  budgetRange: {
    min: number;
    max: number;
    currency: string;
  };
  targetTimeline: string;
  rawDocumentUrl?: string;
  rawDocumentText?: string;
  agentRuns: IAgentRun[];
  proposalScore?: number;
  tags: string[];
  version: number;
  deadline?: Date;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const AgentRunSchema = new Schema<IAgentRun>(
  {
    agentName: { type: String, required: true },
    status: { type: String, enum: ['pending', 'running', 'completed', 'failed'], default: 'pending' },
    startedAt: Date,
    completedAt: Date,
    durationMs: Number,
    tokensUsed: Number,
    outputSummary: String,
    error: String,
  },
  { _id: false }
);

const ProjectSchema = new Schema<IProject>(
  {
    name: { type: String, required: true, trim: true, index: true },
    clientName: { type: String, required: true, trim: true },
    clientContact: {
      name: String,
      email: { type: String, lowercase: true },
      phone: String,
    },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assignedTo: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    documentType: {
      type: String,
      enum: ['rfp', 'rfi', 'tender', 'business_requirements', 'sow', 'other'],
      required: true,
    },
    industry: {
      type: String,
      enum: ['banking_financial', 'healthcare', 'retail_ecommerce', 'manufacturing', 'telecom_media', 'government', 'education', 'energy', 'other'],
      required: true,
    },
    status: {
      type: String,
      enum: ['draft', 'processing', 'review', 'approved', 'submitted', 'won', 'lost'],
      default: 'draft',
      index: true,
    },
    proposalTemplate: { type: String, default: 'accenture' },
    budgetRange: {
      min: { type: Number, default: 0 },
      max: { type: Number, default: 0 },
      currency: { type: String, default: 'USD' },
    },
    targetTimeline: { type: String },
    rawDocumentUrl: { type: String },
    rawDocumentText: { type: String },
    agentRuns: [AgentRunSchema],
    proposalScore: { type: Number, min: 0, max: 100 },
    tags: [{ type: String }],
    version: { type: Number, default: 1 },
    deadline: { type: Date },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual: completion percentage
ProjectSchema.virtual('completionPct').get(function () {
  const total = 6;
  const done = this.agentRuns.filter((r) => r.status === 'completed').length;
  return Math.round((done / total) * 100);
});

// Indexes
ProjectSchema.index({ organizationId: 1, status: 1 });
ProjectSchema.index({ createdAt: -1 });
ProjectSchema.index({ clientName: 'text', name: 'text' });

export const Project = mongoose.model<IProject>('Project', ProjectSchema);
