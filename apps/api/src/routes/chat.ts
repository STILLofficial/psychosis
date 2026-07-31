import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../db.js';
import { chat as askClaude } from '../lib/claude.js';
import { guestId } from '../lib/guest.js';
import { wrap } from '../middleware/error.js';

export const chatRouter = Router();

const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 12,
  message: { error: '잠시 후 다시 말씀해 주세요.' },
});

const schema = z.object({
  message: z.string().trim().min(1).max(2000),
  history: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(4000) }))
    .max(20)
    .default([]),
});

chatRouter.post(
  '/',
  limiter,
  wrap(async (req, res) => {
    const { message, history } = schema.parse(req.body);
    const sessionId = guestId(req, res);

    const { reply, riskLevel } = await askClaude([...history, { role: 'user', content: message }]);

    await prisma.chatLog.createMany({
      data: [
        { sessionId, role: 'user', content: message, riskLevel },
        { sessionId, role: 'assistant', content: reply, riskLevel },
      ],
    });

    res.json({ reply, riskLevel });
  }),
);
