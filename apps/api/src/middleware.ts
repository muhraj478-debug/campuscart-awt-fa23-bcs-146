import type { RequestHandler, ErrorRequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { ZodError } from 'zod';
import mongoose from 'mongoose';
import { config } from './config.js';
import { UserModel, SessionModel } from './models.js';
import { AppError } from './utils.js';
declare global {
  namespace Express {
    interface Request {
      user?: { id: string; name: string; email: string; role: 'student' | 'admin' };
      jti?: string;
    }
  }
}
export const originGuard: RequestHandler = (req, _res, next) => {
  if (
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    ((req.headers.origin && req.headers.origin !== config.origin) ||
      (req.cookies?.campuscart_session && !req.headers.authorization && !req.headers.origin))
  ) {
    return next(new AppError(403, 'Request origin is not allowed'));
  }
  next();
};
export const requireAuth: RequestHandler = async (req, _res, next) => {
  try {
    const authorization = req.headers.authorization;
    const token = authorization?.startsWith('Bearer ')
      ? authorization.slice(7)
      : req.cookies?.campuscart_session;
    if (!token) throw new AppError(401, 'Please sign in to continue');
    const payload = jwt.verify(token, config.secret, {
      algorithms: ['HS256'],
      issuer: 'campuscart',
      audience: 'campuscart-web',
    });
    if (
      typeof payload === 'string' ||
      typeof payload.sub !== 'string' ||
      typeof payload.jti !== 'string'
    )
      throw new AppError(401, 'Session is invalid');
    const session = await SessionModel.findOne({
      jti: payload.jti,
      user: payload.sub,
      expiresAt: { $gt: new Date() },
    });
    if (!session) throw new AppError(401, 'Your session has expired. Please sign in again');
    const user = await UserModel.findById(payload.sub);
    if (!user) throw new AppError(401, 'Account not found');
    req.user = { id: user._id.toString(), name: user.name, email: user.email, role: user.role };
    req.jti = payload.jti;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError)
      return next(new AppError(401, 'Your session has expired. Please sign in again'));
    next(error);
  }
};
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'admin') return next(new AppError(403, 'Administrator access required'));
  next();
};
export const errorHandler: ErrorRequestHandler = (error, req, res, _next) => {
  let status = 500,
    message = 'Something went wrong. Please try again.';
  if (error instanceof AppError) {
    status = error.status;
    message = error.message;
  } else if (error instanceof ZodError) {
    status = 400;
    message = error.issues.map((e) => `${e.path.join('.') || 'Request'}: ${e.message}`).join('; ');
  } else if (error instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = error.message;
  } else if (error?.code === 11000) {
    status = 409;
    message = 'This record already exists';
  } else if (error instanceof SyntaxError && 'body' in error) {
    status = 400;
    message = 'Invalid JSON request body';
  } else if (error?.type === 'entity.too.large') {
    status = 413;
    message = 'Request body is too large';
  }
  if (status >= 500) console.error('API error', req.method, req.path, error);
  res.status(status).json({ error: { message, status } });
};
