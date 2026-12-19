import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { rateLimit } from 'express-rate-limit';
import { UserModel, SessionModel } from '../models.js';
import { config } from '../config.js';
import { AppError, logLine } from '../utils.js';
import { requireAuth } from '../middleware.js';
const router = Router();
router.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 60,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
      error: { message: 'Too many authentication requests. Please try again later.', status: 429 },
    },
  }),
);
const credentials = z
  .object({
    email: z
      .email()
      .max(254)
      .transform((v) => v.toLowerCase().trim()),
    password: z
      .string()
      .min(10)
      .max(72)
      .refine(
        (v) => Buffer.byteLength(v, 'utf8') <= 72,
        'Password must use at most 72 UTF-8 bytes',
      ),
  })
  .strict();
const register = credentials.extend({ name: z.string().trim().min(2).max(80) });
const cookieOptions = {
  httpOnly: true,
  secure: config.secure,
  sameSite: 'lax' as const,
  path: '/api',
  maxAge: 8 * 60 * 60 * 1000,
};
async function issueSession(user: InstanceType<typeof UserModel>, res: import('express').Response) {
  const jti = randomUUID();
  await SessionModel.create({
    jti,
    user: user._id,
    expiresAt: new Date(Date.now() + cookieOptions.maxAge),
  });
  const token = jwt.sign({}, config.secret, {
    subject: user._id.toString(),
    jwtid: jti,
    expiresIn: '8h',
    algorithm: 'HS256',
    issuer: 'campuscart',
    audience: 'campuscart-web',
  });
  res.cookie('campuscart_session', token, cookieOptions);
  return { _id: user._id, name: user.name, email: user.email, role: user.role };
}
router.post('/register', async (req, res) => {
  const input = register.parse(req.body);
  const user = await UserModel.create({
    ...input,
    password: await bcrypt.hash(input.password, 12),
    role: 'student',
  });
  const data = await issueSession(user, res);
  await logLine('audit.jsonl', { action: 'register', user: user._id.toString() });
  res.status(201).json({ data });
});
router.post('/login', async (req, res) => {
  const input = credentials.parse(req.body);
  const user = await UserModel.findOne({ email: input.email }).select('+password');
  if (!user || !(await bcrypt.compare(input.password, user.password)))
    throw new AppError(401, 'Email or password is incorrect');
  const data = await issueSession(user, res);
  res.json({ data });
});
router.get('/me', requireAuth, (req, res) =>
  res.json({
    data: { _id: req.user!.id, name: req.user!.name, email: req.user!.email, role: req.user!.role },
  }),
);
router.post('/logout', requireAuth, async (req, res) => {
  await SessionModel.deleteOne({ jti: req.jti });
  res.clearCookie('campuscart_session', { ...cookieOptions, maxAge: undefined });
  res.json({ data: { message: 'Signed out' } });
});
export default router;
