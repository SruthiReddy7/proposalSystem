import mongoose, { Schema, Document, Types } from 'mongoose';

// ─── Risk Model ───────────────────────────────────────────────────

export type RiskSeverity = 'critical' | 'high' | 'medium' | 'low';
export type RiskCategory = 'technical' | 'project' | 'security' | 'financial' | 'compliance' | 'resource' | 'business';

export interface IRisk extends Document {
  _id: Types.ObjectId;
  projectId: Types.ObjectId;
  organizationId: Types.ObjectId;
  risks: {
    id: string;
    title: string;
    description: string;
    category: RiskCategory;
    severity: RiskSeverity;
    probability: number;       // 0-100
    impact: number;            // 0-100
    riskScore: number;         // probability * impact / 100
    mitigation: string;
    contingency: string;
    owner: string;
    status: 'open' | 'mitigated' | 'accepted' | 'closed';
    reviewDate?: Date;
  }[];
  riskSummary: {
    totalRisks: number;
    criticalCount: number;
    highCount: number;
    mediumCount: number;
    lowCount: number;
    overallRiskLevel: string;
    topRiskAreas: string[];
  };
  rawOutput: string;
  tokensUsed: number;
  createdAt: Date;
  updatedAt: Date;
}

const RiskSchema = new Schema<IRisk>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization' },
    risks: [
      {
        id: String, title: String, description: String,
        category: String, severity: String,
        probability: Number, impact: Number, riskScore: Number,
        mitigation: String, contingency: String, owner: String,
        status: { type: String, default: 'open' },
        reviewDate: Date,
        _id: false,
      },
    ],
    riskSummary: {
      totalRisks: Number, criticalCount: Number, highCount: Number,
      mediumCount: Number, lowCount: Number,
      overallRiskLevel: String, topRiskAreas: [String],
    },
    rawOutput: String,
    tokensUsed: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Risk = mongoose.model<IRisk>('Risk', RiskSchema);

// ─── Proposal Model ───────────────────────────────────────────────

export type ProposalStatus = 'draft' | 'generating' | 'review' | 'approved' | 'rejected' | 'submitted';

export interface IProposal extends Document {
  _id: Types.ObjectId;
  projectId: Types.ObjectId;
  organizationId: Types.ObjectId;
  createdBy: Types.ObjectId;
  version: number;
  status: ProposalStatus;

  sections: {
    coverPage: {
      title: string;
      subtitle: string;
      clientName: string;
      preparedBy: string;
      date: string;
      confidentiality: string;
    };
    tableOfContents: string[];
    executiveSummary: string;
    problemStatement: string;
    proposedSolution: string;
    scopeOfWork: {
      inclusions: string[];
      exclusions: string[];
      assumptions: string[];
    };
    technicalApproach: string;
    architecture: string;
    implementationMethodology: string;
    projectTimeline: string;
    teamStructure: string;
    qualifications: string;
    caseStudies: { title: string; challenge: string; solution: string; outcome: string }[];
    commercials: string;
    budgetSummary: string;
    riskManagement: string;
    roi: string;
    appendix: string;
  };

  qualityScore: {
    overall: number;
    completeness: number;
    technicalDepth: number;
    commercialClarity: number;
    riskCoverage: number;
    executiveSummaryQuality: number;
  };

  metadata: {
    totalPages: number;
    wordCount: number;
    generationTimeMs: number;
    totalTokensUsed: number;
    agentsInvolved: string[];
  };

  pdfUrl?: string;
  docxUrl?: string;
  approvedBy?: Types.ObjectId;
  approvedAt?: Date;
  submittedAt?: Date;

  comments: {
    userId: Types.ObjectId;
    comment: string;
    section?: string;
    createdAt: Date;
  }[];

  createdAt: Date;
  updatedAt: Date;
}

const ProposalSchema = new Schema<IProposal>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    version: { type: Number, default: 1 },
    status: {
      type: String,
      enum: ['draft', 'generating', 'review', 'approved', 'rejected', 'submitted'],
      default: 'draft',
    },
    sections: {
      coverPage: { title: String, subtitle: String, clientName: String, preparedBy: String, date: String, confidentiality: String },
      tableOfContents: [String],
      executiveSummary: String,
      problemStatement: String,
      proposedSolution: String,
      scopeOfWork: { inclusions: [String], exclusions: [String], assumptions: [String] },
      technicalApproach: String,
      architecture: String,
      implementationMethodology: String,
      projectTimeline: String,
      teamStructure: String,
      qualifications: String,
      caseStudies: [{ title: String, challenge: String, solution: String, outcome: String, _id: false }],
      commercials: String,
      budgetSummary: String,
      riskManagement: String,
      roi: String,
      appendix: String,
    },
    qualityScore: {
      overall: Number, completeness: Number, technicalDepth: Number,
      commercialClarity: Number, riskCoverage: Number, executiveSummaryQuality: Number,
    },
    metadata: {
      totalPages: Number, wordCount: Number,
      generationTimeMs: Number, totalTokensUsed: Number, agentsInvolved: [String],
    },
    pdfUrl: String,
    docxUrl: String,
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedAt: Date,
    submittedAt: Date,
    comments: [
      {
        userId: { type: Schema.Types.ObjectId, ref: 'User' },
        comment: String,
        section: String,
        createdAt: { type: Date, default: Date.now },
        _id: false,
      },
    ],
  },
  { timestamps: true }
);

ProposalSchema.index({ projectId: 1, version: -1 });

export const Proposal = mongoose.model<IProposal>('Proposal', ProposalSchema);
