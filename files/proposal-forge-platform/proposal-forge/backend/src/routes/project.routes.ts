// project.routes.ts
import { Router } from 'express';
import {
  createProject, getProjects, getProject,
  updateProject, deleteProject, getProjectStats,
} from '../controllers/project.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();
router.use(authenticate);
router.get('/stats', getProjectStats);
router.route('/').get(getProjects).post(createProject);
router.route('/:id').get(getProject).put(updateProject).delete(authorize('org_admin', 'super_admin'), deleteProject);

export default router;
