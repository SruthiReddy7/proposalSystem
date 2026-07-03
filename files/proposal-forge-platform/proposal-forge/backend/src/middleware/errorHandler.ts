// errorHandler.ts
import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';

export const errorHandler = (err: Error, req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) {
    logger.warn(`[${req.method}] ${req.path} — ${err.message} (${err.statusCode})`);
    return res.status(err.statusCode).json({ success: false, message: err.message });
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    return res.status(400).json({ success: false, message: 'Validation error', details: err.message });
  }

  // JWT error
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }

  logger.error(`Unhandled error: ${err.message}`, err);
  return res.status(500).json({ success: false, message: 'Internal server error' });
};
