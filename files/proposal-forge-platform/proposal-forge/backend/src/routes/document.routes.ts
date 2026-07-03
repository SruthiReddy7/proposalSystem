import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { v4 as uuidv4 } from 'uuid';
import { Project } from '../models/Project.model';
import { authenticate } from '../middleware/auth';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';

const router = Router();
router.use(authenticate);

// Memory storage — upload to S3 manually
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Unsupported file type. Use PDF, DOCX, or TXT.'));
  },
});

const s3 = new S3Client({
  region: process.env.AWS_REGION || 'ap-south-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  },
});

router.post('/:projectId/upload', upload.single('document'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.file) throw new AppError('No file uploaded', 400);
    const { projectId } = req.params;

    const project = await Project.findById(projectId);
    if (!project) throw new AppError('Project not found', 404);

    const fileKey = `documents/${projectId}/${uuidv4()}-${req.file.originalname}`;
    let documentUrl = '';

    // Upload to S3 if credentials are set
    if (process.env.AWS_ACCESS_KEY_ID) {
      await s3.send(new PutObjectCommand({
        Bucket: process.env.S3_BUCKET_NAME!,
        Key: fileKey,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
        Metadata: { projectId, originalName: req.file.originalname },
      }));
      documentUrl = `https://${process.env.S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${fileKey}`;
    }

    // Extract text from file (simple extraction; production uses AWS Textract or OCR)
    let extractedText = '';
    if (req.file.mimetype === 'text/plain') {
      extractedText = req.file.buffer.toString('utf-8');
    } else if (req.file.mimetype === 'application/pdf') {
      // In production: use pdf-parse or AWS Textract
      extractedText = `[PDF Document: ${req.file.originalname}]\n\nDocument content would be extracted here using AWS Textract or pdf-parse library in production. File size: ${req.file.size} bytes.`;
    } else {
      // DOCX: use mammoth in production
      extractedText = `[DOCX Document: ${req.file.originalname}]\n\nDocument content would be extracted here using the mammoth library in production. File size: ${req.file.size} bytes.`;
    }

    await Project.findByIdAndUpdate(projectId, {
      rawDocumentUrl: documentUrl,
      rawDocumentText: extractedText,
    });

    logger.info(`Document uploaded for project ${projectId}: ${req.file.originalname}`);

    res.json({
      success: true,
      data: {
        originalName: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype,
        url: documentUrl,
        extractedText: extractedText.substring(0, 500) + '...',
      },
    });
  } catch (err) { next(err); }
});

// Upload plain text requirements
router.post('/:projectId/text', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { projectId } = req.params;
    const { text } = req.body;
    if (!text || text.length < 50) throw new AppError('Requirements text too short (minimum 50 characters)', 400);

    await Project.findByIdAndUpdate(projectId, { rawDocumentText: text });
    res.json({ success: true, message: 'Requirements text saved', length: text.length });
  } catch (err) { next(err); }
});

export default router;
