import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { nanoid } from 'nanoid';
import { cookieOptions, env } from '../env.js';

const COOKIE = 'pg_id';
const YEAR = 365 * 24 * 60 * 60 * 1000;

export function guestId(req: Request, res: Response): string {
  const existing = req.cookies?.[COOKIE];
  if (typeof existing === 'string' && existing.length >= 12) return existing;

  const id = nanoid(24);
  res.cookie(COOKIE, id, { ...cookieOptions, maxAge: YEAR });
  return id;
}

export function hashSecret(value: string) {
  return crypto.createHmac('sha256', env.JWT_SECRET).update(value).digest('hex');
}
