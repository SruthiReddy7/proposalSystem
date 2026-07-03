// ─── auth.routes.ts ───────────────────────────────────────────────
import { Router } from 'express';
import { register, login, logout, refreshToken, getMe } from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';

const router = Router();
router.post('/register', register);
router.post('/login', login);
router.post('/refresh', refreshToken);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getMe);

export default router;
