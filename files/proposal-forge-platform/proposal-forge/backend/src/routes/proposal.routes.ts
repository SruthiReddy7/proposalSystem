import { Router, Request, Response, NextFunction } from 'express';
import { authenticate } from '../middleware/auth';
import { Proposal } from '../models/Risk.model';
import { Project } from '../models/Project.model';
import { PDFGenerationService } from '../services/pdf.service';
import { AppError } from '../utils/AppError';

const router = Router();
router.use(authenticate);

router.get('/:projectId', async (req, res, next) => {
  try {
    const proposal = await Proposal.findOne({ projectId: req.params.projectId }).sort({ version: -1 });
    if (!proposal) throw new AppError('Proposal not found', 404);
    res.json({ success: true, data: proposal });
  } catch (e) { next(e); }
});

router.get('/:projectId/export/pdf', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { projectId } = req.params;
    const [proposal, project] = await Promise.all([
      Proposal.findOne({ projectId }).sort({ version: -1 }),
      Project.findById(projectId),
    ]);
    if (!proposal || !project) throw new AppError('Proposal or project not found', 404);

    const pdfService = new PDFGenerationService();
    const pdfBuffer = await pdfService.generateProposalPDF({
      proposal,
      clientName: project.clientName,
      projectName: project.name,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${project.name.replace(/\s+/g, '-')}-proposal.pdf"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.send(pdfBuffer);
  } catch (e) { next(e); }
});

router.put('/:proposalId/approve', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as Request & { user: { id: string } }).user.id;
    const proposal = await Proposal.findByIdAndUpdate(
      req.params.proposalId,
      { status: 'approved', approvedBy: userId, approvedAt: new Date() },
      { new: true }
    );
    res.json({ success: true, data: proposal });
  } catch (e) { next(e); }
});

router.post('/:proposalId/comments', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as Request & { user: { id: string } }).user.id;
    const proposal = await Proposal.findByIdAndUpdate(
      req.params.proposalId,
      { $push: { comments: { userId, comment: req.body.comment, section: req.body.section } } },
      { new: true }
    );
    res.json({ success: true, data: proposal });
  } catch (e) { next(e); }
});

export default router;
