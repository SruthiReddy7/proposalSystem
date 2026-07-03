import { BaseAgent, AgentContext, AgentResult } from './BaseAgent';
import { Architecture } from '../models/Architecture.model';
import { WBS, CostEstimate } from '../models/WBS.model';
import { Risk, Proposal } from '../models/Risk.model';
import {
  SOLUTION_ARCHITECT_SYSTEM,
  SOLUTION_ARCHITECT_HUMAN,
  PROJECT_MANAGER_SYSTEM,
  PROJECT_MANAGER_HUMAN,
  COST_ESTIMATION_SYSTEM,
  COST_ESTIMATION_HUMAN,
  RISK_ANALYSIS_SYSTEM,
  RISK_ANALYSIS_HUMAN,
  PROPOSAL_WRITER_SYSTEM,
  PROPOSAL_WRITER_HUMAN,
} from '../prompts/agents.prompts';

// ─── Solution Architect Agent ─────────────────────────────────────

export class SolutionArchitectAgent extends BaseAgent {
  constructor() { super('solution_architect_agent'); }

  getSystemPrompt() { return SOLUTION_ARCHITECT_SYSTEM; }

  async process(context: AgentContext): Promise<AgentResult> {
    const startTime = Date.now();
    try {
      this.emitProgress(context.projectId, 'Analyzing functional requirements for architecture design…', 10);

      const brdContext = JSON.stringify(context.previousOutputs?.requirements || context.requirements);
      const { output, tokensUsed } = await this.runChain(
        SOLUTION_ARCHITECT_SYSTEM,
        SOLUTION_ARCHITECT_HUMAN,
        { requirements: context.requirements, brdContext }
      );

      this.emitProgress(context.projectId, 'Recommending tech stack and microservices…', 50);

      const parsed = this.parseJSON<object>(output);
      if (parsed) {
        await Architecture.findOneAndUpdate(
          { projectId: context.projectId },
          { projectId: context.projectId, organizationId: context.organizationId, ...parsed, rawOutput: output, tokensUsed, processingTimeMs: Date.now() - startTime },
          { upsert: true, new: true }
        );
      }

      this.emitProgress(context.projectId, 'Solution architecture design complete', 100);
      return { success: true, data: parsed, rawOutput: output, tokensUsed, processingTimeMs: Date.now() - startTime };
    } catch (error) {
      const err = error as Error;
      return { success: false, rawOutput: '', tokensUsed: 0, processingTimeMs: Date.now() - startTime, error: err.message };
    }
  }
}

// ─── Project Manager Agent ────────────────────────────────────────

export class ProjectManagerAgent extends BaseAgent {
  constructor() { super('project_manager_agent'); }

  getSystemPrompt() { return PROJECT_MANAGER_SYSTEM; }

  async process(context: AgentContext): Promise<AgentResult> {
    const startTime = Date.now();
    try {
      this.emitProgress(context.projectId, 'Reviewing architecture complexity for work breakdown…', 10);

      const archContext = JSON.stringify(context.previousOutputs?.architecture || {});
      const { output, tokensUsed } = await this.runChain(
        PROJECT_MANAGER_SYSTEM,
        PROJECT_MANAGER_HUMAN,
        { requirements: context.requirements, archContext }
      );

      this.emitProgress(context.projectId, 'Generating WBS, sprint plan, and Gantt timeline…', 60);

      const parsed = this.parseJSON<{ wbs: object; team: object[]; milestones: object[]; sprintPlan: object[] }>(output);
      if (parsed) {
        await WBS.findOneAndUpdate(
          { projectId: context.projectId },
          { projectId: context.projectId, organizationId: context.organizationId, ...parsed, rawOutput: output, tokensUsed },
          { upsert: true, new: true }
        );
      }

      this.emitProgress(context.projectId, 'Project plan and WBS complete', 100);
      return { success: true, data: parsed, rawOutput: output, tokensUsed, processingTimeMs: Date.now() - startTime };
    } catch (error) {
      const err = error as Error;
      return { success: false, rawOutput: '', tokensUsed: 0, processingTimeMs: Date.now() - startTime, error: err.message };
    }
  }
}

// ─── Cost Estimation Agent ────────────────────────────────────────

export class CostEstimationAgent extends BaseAgent {
  constructor() { super('cost_estimation_agent'); }

  getSystemPrompt() { return COST_ESTIMATION_SYSTEM; }

  async process(context: AgentContext): Promise<AgentResult> {
    const startTime = Date.now();
    try {
      this.emitProgress(context.projectId, 'Analyzing team composition and effort estimates…', 10);

      const wbsContext = JSON.stringify(context.previousOutputs?.wbs || {});
      const { output, tokensUsed } = await this.runChain(
        COST_ESTIMATION_SYSTEM,
        COST_ESTIMATION_HUMAN,
        { requirements: context.requirements, wbsContext }
      );

      this.emitProgress(context.projectId, 'Computing budget, ROI, and payment schedule…', 65);

      const parsed = this.parseJSON<object>(output);
      if (parsed) {
        await CostEstimate.findOneAndUpdate(
          { projectId: context.projectId },
          { projectId: context.projectId, organizationId: context.organizationId, ...parsed, rawOutput: output, tokensUsed },
          { upsert: true, new: true }
        );
      }

      this.emitProgress(context.projectId, 'Cost estimation and ROI analysis complete', 100);
      return { success: true, data: parsed, rawOutput: output, tokensUsed, processingTimeMs: Date.now() - startTime };
    } catch (error) {
      const err = error as Error;
      return { success: false, rawOutput: '', tokensUsed: 0, processingTimeMs: Date.now() - startTime, error: err.message };
    }
  }
}

// ─── Risk Analysis Agent ──────────────────────────────────────────

export class RiskAnalysisAgent extends BaseAgent {
  constructor() { super('risk_analysis_agent'); }

  getSystemPrompt() { return RISK_ANALYSIS_SYSTEM; }

  async process(context: AgentContext): Promise<AgentResult> {
    const startTime = Date.now();
    try {
      this.emitProgress(context.projectId, 'Scanning for technical and project risks…', 10);

      const prevContext = JSON.stringify(context.previousOutputs || {});
      const { output, tokensUsed } = await this.runChain(
        RISK_ANALYSIS_SYSTEM,
        RISK_ANALYSIS_HUMAN,
        { requirements: context.requirements, prevContext }
      );

      this.emitProgress(context.projectId, 'Building risk matrix and mitigation strategies…', 65);

      const parsed = this.parseJSON<{ risks: object[]; riskSummary: object }>(output);
      if (parsed) {
        await Risk.findOneAndUpdate(
          { projectId: context.projectId },
          { projectId: context.projectId, organizationId: context.organizationId, ...parsed, rawOutput: output, tokensUsed },
          { upsert: true, new: true }
        );
      }

      this.emitProgress(context.projectId, 'Risk register complete', 100);
      return { success: true, data: parsed, rawOutput: output, tokensUsed, processingTimeMs: Date.now() - startTime };
    } catch (error) {
      const err = error as Error;
      return { success: false, rawOutput: '', tokensUsed: 0, processingTimeMs: Date.now() - startTime, error: err.message };
    }
  }
}

// ─── Proposal Writer Agent ────────────────────────────────────────

export class ProposalWriterAgent extends BaseAgent {
  constructor() { super('proposal_writer_agent'); }

  getSystemPrompt() { return PROPOSAL_WRITER_SYSTEM; }

  async process(context: AgentContext): Promise<AgentResult> {
    const startTime = Date.now();
    try {
      this.emitProgress(context.projectId, 'Compiling outputs from all agents…', 5);

      const allOutputs = JSON.stringify(context.previousOutputs || {});
      const { output, tokensUsed } = await this.runChain(
        PROPOSAL_WRITER_SYSTEM,
        PROPOSAL_WRITER_HUMAN,
        { requirements: context.requirements, allOutputs }
      );

      this.emitProgress(context.projectId, 'Writing executive summary and proposal sections…', 50);

      const parsed = this.parseJSON<{ sections: object; qualityScore: object; metadata: object }>(output);

      const qualityScore = this.calculateQualityScore(parsed);

      if (parsed) {
        await Proposal.findOneAndUpdate(
          { projectId: context.projectId, version: 1 },
          {
            projectId: context.projectId,
            organizationId: context.organizationId,
            status: 'review',
            sections: parsed.sections,
            qualityScore,
            metadata: { ...((parsed.metadata as object) || {}), totalTokensUsed: tokensUsed, generationTimeMs: Date.now() - startTime },
          },
          { upsert: true, new: true }
        );
      }

      this.emitProgress(context.projectId, 'Proposal generation complete — ready for review!', 100);
      return { success: true, data: parsed, rawOutput: output, tokensUsed, processingTimeMs: Date.now() - startTime };
    } catch (error) {
      const err = error as Error;
      return { success: false, rawOutput: '', tokensUsed: 0, processingTimeMs: Date.now() - startTime, error: err.message };
    }
  }

  private calculateQualityScore(data: unknown): object {
    // Simple heuristic scoring; in production use a dedicated scoring LLM call
    const base = 75;
    const d = data as Record<string, unknown>;
    const sections = d?.sections as Record<string, unknown>;
    const bonus = sections ? Math.min(25, Object.keys(sections).length * 2) : 0;
    const overall = base + bonus;
    return {
      overall,
      completeness: Math.min(100, overall + 5),
      technicalDepth: Math.min(100, overall - 3),
      commercialClarity: Math.min(100, overall + 2),
      riskCoverage: Math.min(100, overall - 5),
      executiveSummaryQuality: Math.min(100, overall + 4),
    };
  }
}
