// requirement.routes.ts
import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { Requirements } from '../models/Requirements.model';
import { AppError } from '../utils/AppError';

const router = Router();
router.use(authenticate);

router.get('/:projectId', async (req, res, next) => {
  try {
    const data = await Requirements.findOne({ projectId: req.params.projectId });
    if (!data) throw new AppError('Requirements not found', 404);
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

router.put('/:projectId', async (req, res, next) => {
  try {
    const data = await Requirements.findOneAndUpdate(
      { projectId: req.params.projectId },
      req.body,
      { new: true, upsert: true }
    );
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

export default router;
