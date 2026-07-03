import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

export const requestId = (_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Request-Id', uuidv4());
  next();
};
