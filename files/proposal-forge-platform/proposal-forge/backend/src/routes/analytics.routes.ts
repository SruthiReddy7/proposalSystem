// analytics.routes.ts
import { Router, Request, Response, NextFunction } from 'express';
import { authenticate } from '../middleware/auth';
import { Project } from '../models/Project.model';

const router = Router();
router.use(authenticate);

router.get('/dashboard', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const orgId = (req as Request & { user: { organizationId: string } }).user.organizationId;

    const [statusBreakdown, monthlyProposals, avgScore] = await Promise.all([
      Project.aggregate([
        { $match: { organizationId: orgId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Project.aggregate([
        { $match: { organizationId: orgId, createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Project.aggregate([
        { $match: { organizationId: orgId, proposalScore: { $exists: true } } },
        { $group: { _id: null, avgScore: { $avg: '$proposalScore' } } },
      ]),
    ]);

    res.json({
      success: true,
      data: { statusBreakdown, monthlyProposals, avgScore: avgScore[0]?.avgScore || 0 },
    });
  } catch (e) { next(e); }
});

export default router;
