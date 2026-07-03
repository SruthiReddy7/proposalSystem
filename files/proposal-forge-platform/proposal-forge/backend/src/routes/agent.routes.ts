import { Router } from 'express';
import { runPipeline, runSingleAgent, getPipelineStatus, getAgentOutputs } from '../controllers/agent.controller';
import { authenticate } from '../middleware/auth';

const router = Router();
router.use(authenticate);
router.post('/:projectId/run', runPipeline);
router.post('/:projectId/run/:agentName', runSingleAgent);
router.get('/:projectId/status', getPipelineStatus);
router.get('/:projectId/outputs', getAgentOutputs);

export default router;
