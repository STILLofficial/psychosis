import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../env.js';

export const ADMIN_COOKIE = 'pa_token';

export type AdminClaims = { sub: string; role: 'admin' };

export function signAdmin(username: string) {
  return jwt.sign({ sub: username, role: 'admin' } satisfies AdminClaims, env.JWT_SECRET, {
    expiresIn: '12h',
  });
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const bearer = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  const token = bearer || req.cookies?.[ADMIN_COOKIE];

  if (!token) return res.status(401).json({ error: '로그인이 필요합니다.' });

  try {
    const claims = jwt.verify(token, env.JWT_SECRET) as AdminClaims;
    if (claims.role !== 'admin') throw new Error('role');
    (req as Request & { admin: AdminClaims }).admin = claims;
    next();
  } catch {
    res.status(401).json({ error: '세션이 만료되었습니다. 다시 로그인해 주세요.' });
  }
}
