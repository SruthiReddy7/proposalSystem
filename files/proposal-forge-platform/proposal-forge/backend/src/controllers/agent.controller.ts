import { Request, Response, NextFunction } from 'express';
import { AgentOrchestrator } from '../agents/AgentOrchestrator';
import { Project } from '../models/Project.model';
import { Requirements } from '../models/Requirements.model';
import { Architecture } from '../models/Architecture.model';
import { WBS, CostEstimate } from '../models/WBS.model';
import { Risk, Proposal } from '../models/Risk.model';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';

interface AuthRequest extends Request {
  user: { id: string; role: string; organizationId: string };
}

export const runPipeline = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { projectId } = req.params;
    const { organizationId } = (req as AuthRequest).user;

    const project = await Project.findById(projectId);
    if (!project) throw new AppError('Project not found', 404);

    const requirements = project.rawDocumentText;
    if (!requirements) throw new AppError('No requirements document found. Upload a document first.', 400);

    if (project.status === 'processing') {
      throw new AppError('Pipeline is already running for this project', 409);
    }

    // Respond immediately — pipeline runs async
    res.json({
      success: true,
      message: 'Agent pipeline started. Connect to websocket for real-time updates.',
      projectId,
    });

    // Run pipeline asynchronously
    const orchestrator = new AgentOrchestrator();
    orchestrator.runPipeline({ projectId, organizationId, requirements })
      .then((result) => logger.info(`Pipeline completed for ${projectId}:`, result))
      .catch((err) => logger.error(`Pipeline failed for ${projectId}:`, err));

  } catch (err) { next(err); }
};

export const runSingleAgent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { projectId, agentName } = req.params;
    const { organizationId } = (req as AuthRequest).user;

    const validAgents = [
      'business_analyst_agent', 'solution_architect_agent', 'project_manager_agent',
      'cost_estimation_agent', 'risk_analysis_agent', 'proposal_writer_agent',
    ];
    if (!validAgents.includes(agentName)) throw new AppError('Invalid agent name', 400);

    const project = await Project.findById(projectId);
    if (!project) throw new AppError('Project not found', 404);
    if (!project.rawDocumentText) throw new AppError('No requirements document', 400);

    res.json({ success: true, message: `${agentName} started` });

    const orchestrator = new AgentOrchestrator();
    orchestrator.runSingleAgent(agentName, {
      projectId,
      organizationId,
      requirements: project.rawDocumentText,
    }).catch((err) => logger.error(`Agent ${agentName} failed:`, err));

  } catch (err) { next(err); }
};

export const getPipelineStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { projectId } = req.params;
    const project = await Project.findById(projectId, 'status agentRuns proposalScore');
    if (!project) throw new AppError('Project not found', 404);
    res.json({ success: true, data: { status: project.status, agentRuns: project.agentRuns, proposalScore: project.proposalScore } });
  } catch (err) { next(err); }
};

export const getAgentOutputs = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { projectId } = req.params;

    const [requirements, architecture, wbs, costEstimate, risk, proposal] = await Promise.all([
      Requirements.findOne({ projectId }),
      Architecture.findOne({ projectId }),
      WBS.findOne({ projectId }),
      CostEstimate.findOne({ projectId }),
      Risk.findOne({ projectId }),
      Proposal.findOne({ projectId }).sort({ version: -1 }),
    ]);

    res.json({
      success: true,
      data: { requirements, architecture, wbs, costEstimate, risk, proposal },
    });
  } catch (err) { next(err); }
};
