import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { ALLOWED_MIME, MAX_UPLOAD_BYTES, buildKey, presignUpload, publicUrl } from '../lib/r2.js';
import { wrap } from '../middleware/error.js';

export const uploads = Router();

const limiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: 20 });

const schema = z.object({
  contentType: z.enum(ALLOWED_MIME as [string, ...string[]]),
  size: z.number().int().positive().max(MAX_UPLOAD_BYTES),
  folder: z.enum(['diary', 'archive', 'crew', 'movie']).default('diary'),
});

uploads.post(
  '/presign',
  limiter,
  wrap(async (req, res) => {
    const { contentType, folder } = schema.parse(req.body);
    const key = buildKey(folder, contentType);
    const url = await presignUpload(key, contentType);
    res.json({ uploadUrl: url, key, publicUrl: publicUrl(key), expiresIn: 300 });
  }),
);
