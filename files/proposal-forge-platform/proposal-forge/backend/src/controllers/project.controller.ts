import { Request, Response, NextFunction } from 'express';
import { Project } from '../models/Project.model';
import { AppError } from '../utils/AppError';
import { cacheGet, cacheSet, cacheDel } from '../config/redis';

interface AuthRequest extends Request {
  user: { id: string; role: string; organizationId: string };
}

export const createProject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id: createdBy, organizationId } = (req as AuthRequest).user;
    const project = await Project.create({
      ...req.body,
      createdBy,
      organizationId,
      agentRuns: [],
    });
    res.status(201).json({ success: true, data: project });
  } catch (err) { next(err); }
};

export const getProjects = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId } = (req as AuthRequest).user;
    const { page = 1, limit = 20, status, search } = req.query;

    const cacheKey = `projects:${organizationId}:${page}:${status}:${search}`;
    const cached = await cacheGet(cacheKey);
    if (cached) return res.json({ success: true, ...cached });

    const query: Record<string, unknown> = { organizationId };
    if (status) query.status = status;
    if (search) query.$text = { $search: search as string };

    const [projects, total] = await Promise.all([
      Project.find(query)
        .populate('createdBy', 'firstName lastName email')
        .sort({ createdAt: -1 })
        .skip((+page - 1) * +limit)
        .limit(+limit),
      Project.countDocuments(query),
    ]);

    const payload = { data: projects, total, page: +page, pages: Math.ceil(total / +limit) };
    await cacheSet(cacheKey, payload, 60);

    return res.json({ success: true, ...payload });
  } catch (err) { return next(err); }
};

export const getProject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('createdBy', 'firstName lastName email avatar')
      .populate('assignedTo', 'firstName lastName email');
    if (!project) throw new AppError('Project not found', 404);
    res.json({ success: true, data: project });
  } catch (err) { next(err); }
};

export const updateProject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const project = await Project.findByIdAndUpdate(
      req.params.id,
      { ...req.body, $inc: { version: 0 } },
      { new: true, runValidators: true }
    );
    if (!project) throw new AppError('Project not found', 404);
    await cacheDel(`projects:${project.organizationId}:*`);
    res.json({ success: true, data: project });
  } catch (err) { next(err); }
};

export const deleteProject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) throw new AppError('Project not found', 404);
    res.json({ success: true, message: 'Project deleted' });
  } catch (err) { next(err); }
};

export const getProjectStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId } = (req as AuthRequest).user;
    const stats = await Project.aggregate([
      { $match: { organizationId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          avgScore: { $avg: '$proposalScore' },
        },
      },
    ]);
    res.json({ success: true, data: stats });
  } catch (err) { next(err); }
};
