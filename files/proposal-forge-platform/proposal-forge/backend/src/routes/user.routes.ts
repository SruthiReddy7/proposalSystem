import { Router, Request, Response, NextFunction } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { User } from '../models/User.model';
import { AppError } from '../utils/AppError';

const router = Router();
router.use(authenticate);

router.get('/', authorize('org_admin', 'super_admin'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const orgId = (req as Request & { user: { organizationId: string } }).user.organizationId;
    const users = await User.find({ organizationId: orgId }).select('-password -refreshTokens');
    res.json({ success: true, data: users });
  } catch (e) { next(e); }
});

router.put('/profile', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as Request & { user: { id: string } }).user.id;
    const { firstName, lastName, preferences } = req.body;
    const user = await User.findByIdAndUpdate(userId, { firstName, lastName, preferences }, { new: true });
    res.json({ success: true, data: user });
  } catch (e) { next(e); }
});

router.put('/:id/role', authorize('org_admin', 'super_admin'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { new: true });
    if (!user) throw new AppError('User not found', 404);
    res.json({ success: true, data: user });
  } catch (e) { next(e); }
});

export default router;
