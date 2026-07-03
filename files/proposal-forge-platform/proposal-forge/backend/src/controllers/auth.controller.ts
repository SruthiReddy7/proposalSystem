import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.model';
import { Organization } from '../models/Organization.model';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';

const signToken = (userId: string, role: string) =>
  jwt.sign({ id: userId, role }, process.env.JWT_SECRET!, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const signRefreshToken = (userId: string) =>
  jwt.sign({ id: userId }, process.env.JWT_REFRESH_SECRET!, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  });

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { firstName, lastName, email, password, organizationName } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) throw new AppError('Email already in use', 409);

    // Create org for new registrations
    const slug = organizationName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    const org = await Organization.create({ name: organizationName, slug });

    const user = await User.create({
      firstName,
      lastName,
      email,
      password,
      role: 'org_admin',
      organizationId: org._id,
    });

    const token = signToken(user._id.toString(), user.role);
    const refreshToken = signRefreshToken(user._id.toString());

    await User.findByIdAndUpdate(user._id, { $push: { refreshTokens: refreshToken } });

    logger.info(`New user registered: ${email}`);

    res.status(201).json({
      success: true,
      token,
      refreshToken,
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        organizationId: org._id,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) throw new AppError('Email and password required', 400);

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      throw new AppError('Invalid credentials', 401);
    }

    if (!user.isActive) throw new AppError('Account is deactivated', 403);

    const token = signToken(user._id.toString(), user.role);
    const refreshToken = signRefreshToken(user._id.toString());

    user.lastLoginAt = new Date();
    user.refreshTokens.push(refreshToken);
    await user.save({ validateBeforeSave: false });

    res.json({
      success: true,
      token,
      refreshToken,
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        organizationId: user.organizationId,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const refreshToken = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken: token } = req.body;
    if (!token) throw new AppError('Refresh token required', 400);

    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET!) as { id: string };
    const user = await User.findById(decoded.id).select('+refreshTokens');
    if (!user || !user.refreshTokens.includes(token)) {
      throw new AppError('Invalid refresh token', 401);
    }

    const newToken = signToken(user._id.toString(), user.role);
    const newRefresh = signRefreshToken(user._id.toString());

    user.refreshTokens = user.refreshTokens.filter((t) => t !== token);
    user.refreshTokens.push(newRefresh);
    await user.save({ validateBeforeSave: false });

    res.json({ success: true, token: newToken, refreshToken: newRefresh });
  } catch (err) {
    next(err);
  }
};

export const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken: token } = req.body;
    const userId = (req as Request & { user: { id: string } }).user.id;

    await User.findByIdAndUpdate(userId, { $pull: { refreshTokens: token } });
    res.json({ success: true, message: 'Logged out' });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as Request & { user: { id: string } }).user.id;
    const user = await User.findById(userId).populate('organizationId');
    if (!user) throw new AppError('User not found', 404);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};
