import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IFunctionalRequirement {
  id: string;
  title: string;
  description: string;
  priority: 'must_have' | 'should_have' | 'could_have' | 'wont_have';
  category: string;
  acceptanceCriteria: string[];
  source?: string;
}

export interface INonFunctionalRequirement {
  id: string;
  category: 'performance' | 'security' | 'scalability' | 'reliability' | 'usability' | 'maintainability' | 'compliance';
  requirement: string;
  metric?: string;
  target?: string;
}

export interface IUserStory {
  id: string;
  title: string;
  asA: string;
  iWantTo: string;
  soThat: string;
  acceptanceCriteria: string[];
  priority: 'critical' | 'high' | 'medium' | 'low';
  storyPoints?: number;
  epicName?: string;
}

export interface IGapAnalysis {
  currentState: string;
  desiredState: string;
  gap: string;
  recommendation: string;
}

export interface IRequirements extends Document {
  _id: Types.ObjectId;
  projectId: Types.ObjectId;
  organizationId: Types.ObjectId;
  version: number;

  // BRD
  brd: {
    executiveSummary: string;
    businessObjectives: string[];
    currentChallenges: string[];
    proposedSolution: string;
    scopeInclusion: string[];
    scopeExclusion: string[];
    assumptions: string[];
    constraints: string[];
    successMetrics: { metric: string; target: string }[];
    stakeholders: { name: string; role: string; interest: string }[];
  };

  // SRS
  srs: {
    systemOverview: string;
    systemContext: string;
    functionalRequirements: IFunctionalRequirement[];
    nonFunctionalRequirements: INonFunctionalRequirement[];
    interfaceRequirements: string[];
    dataRequirements: string[];
    securityRequirements: string[];
  };

  userStories: IUserStory[];
  gapAnalysis: IGapAnalysis[];
  rawAnalysis: string;

  generatedBy: string;
  tokensUsed: number;
  processingTimeMs: number;
  createdAt: Date;
  updatedAt: Date;
}

const FunctionalReqSchema = new Schema<IFunctionalRequirement>(
  {
    id: String,
    title: String,
    description: String,
    priority: { type: String, enum: ['must_have', 'should_have', 'could_have', 'wont_have'] },
    category: String,
    acceptanceCriteria: [String],
    source: String,
  },
  { _id: false }
);

const NonFunctionalReqSchema = new Schema<INonFunctionalRequirement>(
  {
    id: String,
    category: String,
    requirement: String,
    metric: String,
    target: String,
  },
  { _id: false }
);

const UserStorySchema = new Schema<IUserStory>(
  {
    id: String,
    title: String,
    asA: String,
    iWantTo: String,
    soThat: String,
    acceptanceCriteria: [String],
    priority: { type: String, enum: ['critical', 'high', 'medium', 'low'] },
    storyPoints: Number,
    epicName: String,
  },
  { _id: false }
);

const RequirementsSchema = new Schema<IRequirements>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
    version: { type: Number, default: 1 },
    brd: {
      executiveSummary: String,
      businessObjectives: [String],
      currentChallenges: [String],
      proposedSolution: String,
      scopeInclusion: [String],
      scopeExclusion: [String],
      assumptions: [String],
      constraints: [String],
      successMetrics: [{ metric: String, target: String }],
      stakeholders: [{ name: String, role: String, interest: String }],
    },
    srs: {
      systemOverview: String,
      systemContext: String,
      functionalRequirements: [FunctionalReqSchema],
      nonFunctionalRequirements: [NonFunctionalReqSchema],
      interfaceRequirements: [String],
      dataRequirements: [String],
      securityRequirements: [String],
    },
    userStories: [UserStorySchema],
    gapAnalysis: [
      {
        currentState: String,
        desiredState: String,
        gap: String,
        recommendation: String,
        _id: false,
      },
    ],
    rawAnalysis: String,
    generatedBy: { type: String, default: 'business_analyst_agent' },
    tokensUsed: { type: Number, default: 0 },
    processingTimeMs: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Requirements = mongoose.model<IRequirements>('Requirements', RequirementsSchema);
