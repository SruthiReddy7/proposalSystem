import { BusinessAnalystAgent } from './BusinessAnalystAgent';
import {
  SolutionArchitectAgent,
  ProjectManagerAgent,
  CostEstimationAgent,
  RiskAnalysisAgent,
  ProposalWriterAgent,
} from './Agents';
import { Project } from '../models/Project.model';
import { logger } from '../utils/logger';
import { io } from '../index';

export interface OrchestrationOptions {
  projectId: string;
  organizationId: string;
  requirements: string;
  agentsToRun?: string[];
}

export interface OrchestrationResult {
  success: boolean;
  projectId: string;
  agentResults: Record<string, { success: boolean; tokensUsed: number; processingTimeMs: number; error?: string }>;
  totalTokensUsed: number;
  totalTimeMs: number;
  proposalScore?: number;
}

export class AgentOrchestrator {
  private agents = [
    new BusinessAnalystAgent(),
    new SolutionArchitectAgent(),
    new ProjectManagerAgent(),
    new CostEstimationAgent(),
    new RiskAnalysisAgent(),
    new ProposalWriterAgent(),
  ];

  async runPipeline(options: OrchestrationOptions): Promise<OrchestrationResult> {
    const { projectId, organizationId, requirements, agentsToRun } = options;
    const startTime = Date.now();
    const agentResults: OrchestrationResult['agentResults'] = {};
    const previousOutputs: Record<string, unknown> = {};
    let totalTokens = 0;

    logger.info(`[Orchestrator] Starting pipeline for project ${projectId}`);

    // Mark project as processing
    await Project.findByIdAndUpdate(projectId, { status: 'processing' });

    io.to(`project:${projectId}`).emit('pipeline:started', {
      projectId,
      totalAgents: this.agents.length,
      timestamp: new Date().toISOString(),
    });

    const agentsToExecute = agentsToRun
      ? this.agents.filter((a) => agentsToRun.includes(a.getName()))
      : this.agents;

    for (const agent of agentsToExecute) {
      const agentName = agent.getName();

      try {
        // Update agent run status in DB
        await Project.findByIdAndUpdate(projectId, {
          $push: {
            agentRuns: {
              agentName,
              status: 'running',
              startedAt: new Date(),
            },
          },
        });

        io.to(`project:${projectId}`).emit('agent:started', { agent: agentName, timestamp: new Date().toISOString() });

        const result = await agent.process({
          projectId,
          organizationId,
          requirements,
          previousOutputs,
        });

        agentResults[agentName] = {
          success: result.success,
          tokensUsed: result.tokensUsed,
          processingTimeMs: result.processingTimeMs,
          error: result.error,
        };

        if (result.success && result.data) {
          previousOutputs[agentName.replace('_agent', '')] = result.data;
        }

        totalTokens += result.tokensUsed;

        // Update agent run in DB
        await Project.findOneAndUpdate(
          { _id: projectId, 'agentRuns.agentName': agentName },
          {
            $set: {
              'agentRuns.$.status': result.success ? 'completed' : 'failed',
              'agentRuns.$.completedAt': new Date(),
              'agentRuns.$.durationMs': result.processingTimeMs,
              'agentRuns.$.tokensUsed': result.tokensUsed,
              'agentRuns.$.outputSummary': result.rawOutput.substring(0, 500),
              'agentRuns.$.error': result.error,
            },
          }
        );

        io.to(`project:${projectId}`).emit('agent:completed', {
          agent: agentName,
          success: result.success,
          tokensUsed: result.tokensUsed,
          timestamp: new Date().toISOString(),
        });

        logger.info(`[Orchestrator] ${agentName} completed in ${result.processingTimeMs}ms using ${result.tokensUsed} tokens`);

        // Small delay between agents to avoid rate limits
        await new Promise((r) => setTimeout(r, 500));
      } catch (err) {
        const error = err as Error;
        logger.error(`[Orchestrator] ${agentName} threw unexpected error`, error);
        agentResults[agentName] = { success: false, tokensUsed: 0, processingTimeMs: 0, error: error.message };
      }
    }

    // Update project status to review
    const allSucceeded = Object.values(agentResults).every((r) => r.success);
    await Project.findByIdAndUpdate(projectId, { status: allSucceeded ? 'review' : 'processing' });

    const totalTimeMs = Date.now() - startTime;

    io.to(`project:${projectId}`).emit('pipeline:completed', {
      projectId,
      success: allSucceeded,
      totalTokensUsed: totalTokens,
      totalTimeMs,
      timestamp: new Date().toISOString(),
    });

    logger.info(`[Orchestrator] Pipeline complete for project ${projectId} in ${totalTimeMs}ms`);

    return {
      success: allSucceeded,
      projectId,
      agentResults,
      totalTokensUsed: totalTokens,
      totalTimeMs,
    };
  }

  async runSingleAgent(agentName: string, options: OrchestrationOptions): Promise<OrchestrationResult> {
    return this.runPipeline({ ...options, agentsToRun: [agentName] });
  }
}
