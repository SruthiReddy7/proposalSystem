import mongoose, { Schema, Document, Types } from 'mongoose';

// ─── WBS Model ───────────────────────────────────────────────────

export interface IWBSTask {
  id: string;
  wbsCode: string;
  name: string;
  description: string;
  phase: string;
  level: number;
  parentId?: string;
  estimatedHours: number;
  assignedRoles: string[];
  startWeek: number;
  endWeek: number;
  dependencies: string[];
  deliverables: string[];
  status: 'not_started' | 'in_progress' | 'completed';
  milestoneFlag: boolean;
}

export interface IWBS extends Document {
  _id: Types.ObjectId;
  projectId: Types.ObjectId;
  organizationId: Types.ObjectId;
  version: number;
  totalDurationWeeks: number;
  totalHours: number;
  phases: {
    name: string;
    description: string;
    startWeek: number;
    endWeek: number;
    hours: number;
  }[];
  tasks: IWBSTask[];
  team: {
    role: string;
    count: number;
    allocationPct: number;
    ratePerHour: number;
    totalHours: number;
  }[];
  milestones: {
    name: string;
    week: number;
    deliverable: string;
    paymentTrigger: boolean;
    paymentPct?: number;
  }[];
  sprintPlan: {
    sprintNumber: number;
    goal: string;
    weeks: string;
    stories: string[];
    velocity: number;
  }[];
  rawOutput: string;
  tokensUsed: number;
  createdAt: Date;
  updatedAt: Date;
}

const WBSSchema = new Schema<IWBS>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization' },
    version: { type: Number, default: 1 },
    totalDurationWeeks: Number,
    totalHours: Number,
    phases: [{ name: String, description: String, startWeek: Number, endWeek: Number, hours: Number, _id: false }],
    tasks: [
      {
        id: String, wbsCode: String, name: String, description: String,
        phase: String, level: Number, parentId: String,
        estimatedHours: Number, assignedRoles: [String],
        startWeek: Number, endWeek: Number, dependencies: [String],
        deliverables: [String], milestoneFlag: Boolean,
        status: { type: String, default: 'not_started' },
        _id: false,
      },
    ],
    team: [{ role: String, count: Number, allocationPct: Number, ratePerHour: Number, totalHours: Number, _id: false }],
    milestones: [
      { name: String, week: Number, deliverable: String, paymentTrigger: Boolean, paymentPct: Number, _id: false },
    ],
    sprintPlan: [
      { sprintNumber: Number, goal: String, weeks: String, stories: [String], velocity: Number, _id: false },
    ],
    rawOutput: String,
    tokensUsed: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const WBS = mongoose.model<IWBS>('WBS', WBSSchema);

// ─── Cost Estimate Model ──────────────────────────────────────────

export interface ICostEstimate extends Document {
  _id: Types.ObjectId;
  projectId: Types.ObjectId;
  organizationId: Types.ObjectId;
  version: number;
  currency: string;

  breakdown: {
    category: string;
    description: string;
    hours: number;
    ratePerHour: number;
    amount: number;
    percentage: number;
  }[];

  summary: {
    totalHours: number;
    laborCost: number;
    infrastructureCost: number;
    licenseCost: number;
    contingency: number;
    contingencyPct: number;
    totalCost: number;
    blendedRate: number;
  };

  paymentSchedule: {
    milestone: string;
    dueDate: string;
    percentage: number;
    amount: number;
    description: string;
  }[];

  roi: {
    estimatedAnnualSavings: number;
    estimatedRevenueUplift: number;
    paybackPeriodMonths: number;
    threeYearROIPct: number;
    npv: number;
  };

  assumptions: string[];
  exclusions: string[];
  validityDays: number;

  rawOutput: string;
  tokensUsed: number;
  createdAt: Date;
  updatedAt: Date;
}

const CostEstimateSchema = new Schema<ICostEstimate>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization' },
    version: { type: Number, default: 1 },
    currency: { type: String, default: 'USD' },
    breakdown: [
      {
        category: String, description: String, hours: Number,
        ratePerHour: Number, amount: Number, percentage: Number, _id: false,
      },
    ],
    summary: {
      totalHours: Number, laborCost: Number, infrastructureCost: Number,
      licenseCost: Number, contingency: Number, contingencyPct: Number,
      totalCost: Number, blendedRate: Number,
    },
    paymentSchedule: [
      { milestone: String, dueDate: String, percentage: Number, amount: Number, description: String, _id: false },
    ],
    roi: {
      estimatedAnnualSavings: Number, estimatedRevenueUplift: Number,
      paybackPeriodMonths: Number, threeYearROIPct: Number, npv: Number,
    },
    assumptions: [String],
    exclusions: [String],
    validityDays: { type: Number, default: 90 },
    rawOutput: String,
    tokensUsed: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const CostEstimate = mongoose.model<ICostEstimate>('CostEstimate', CostEstimateSchema);
