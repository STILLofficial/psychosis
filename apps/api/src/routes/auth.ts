import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { cookieOptions, env } from '../env.js';
import { ADMIN_COOKIE, requireAdmin, signAdmin } from '../middleware/auth.js';
import { HttpError, wrap } from '../middleware/error.js';

export const auth = Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { error: '로그인 시도가 많습니다. 잠시 후 다시 시도해 주세요.' },
});

const schema = z.object({ username: z.string().min(1), password: z.string().min(1) });

auth.post(
  '/login',
  limiter,
  wrap(async (req, res) => {
    const { username, password } = schema.parse(req.body);
    const okUser = username === env.ADMIN_USERNAME;
    const okPass = await bcrypt.compare(password, env.ADMIN_PASSWORD_HASH);
    if (!okUser || !okPass) throw new HttpError(401, '아이디 또는 비밀번호가 올바르지 않습니다.');

    const token = signAdmin(username);
    res.cookie(ADMIN_COOKIE, token, { ...cookieOptions, maxAge: 12 * 60 * 60 * 1000 });
    res.json({ token, username });
  }),
);

auth.post('/logout', (_req, res) => {
  res.clearCookie(ADMIN_COOKIE, { path: '/', ...(cookieOptions.domain ? { domain: cookieOptions.domain } : {}) });
  res.json({ ok: true });
});

auth.get('/me', requireAdmin, (req, res) => {
  res.json({ username: (req as never as { admin: { sub: string } }).admin.sub });
});
