import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { publicUrl } from '../lib/r2.js';
import { requireAdmin } from '../middleware/auth.js';
import { HttpError, wrap } from '../middleware/error.js';

export const admin = Router();
admin.use(requireAdmin);

const withUrl = <T extends { imageKey?: string | null }>(data: T) => ({
  ...data,
  ...(data.imageKey !== undefined ? { imageUrl: data.imageKey ? publicUrl(data.imageKey) : null } : {}),
});

admin.get(
  '/stats',
  wrap(async (_req, res) => {
    const [diaries, comments, crisis, recent, byCategory] = await Promise.all([
      prisma.diary.count(),
      prisma.comment.count(),
      prisma.diary.count({ where: { riskLevel: 'crisis' } }),
      prisma.diary.count({ where: { createdAt: { gte: new Date(Date.now() - 7 * 864e5) } } }),
      prisma.diary.groupBy({ by: ['category'], _count: { category: true } }),
    ]);
    res.json({ diaries, comments, crisis, recent7d: recent, byCategory });
  }),
);

const archiveSchema = z.object({
  archiveType: z.enum(['TIMELINE', 'GALLERY', 'VIDEO']),
  title: z.string().trim().min(1).max(200),
  content: z.string().max(20000).optional().nullable(),
  date: z.coerce.date().optional().nullable(),
  person: z.enum(['JUEUN', 'MOM']).optional().nullable(),
  imageKey: z.string().max(200).optional().nullable(),
  youtubeId: z.string().max(20).optional().nullable(),
  displayOrder: z.number().int().default(0),
});

const crewSchema = z.object({
  name: z.string().trim().min(1).max(60),
  role: z.string().trim().min(1).max(60),
  bio: z.string().max(4000).optional().nullable(),
  imageKey: z.string().max(200).optional().nullable(),
  displayOrder: z.number().int().default(0),
});

const movieSchema = z.object({
  logline: z.string().max(1000).optional().nullable(),
  directorNote: z.string().max(20000).optional().nullable(),
  synopsis: z.string().max(20000).optional().nullable(),
  posterKey: z.string().max(200).optional().nullable(),
  trailerId: z.string().max(20).optional().nullable(),
});

const characterSchema = z.object({
  name: z.string().trim().min(1).max(60),
  description: z.string().max(4000).optional().nullable(),
  imageKey: z.string().max(200).optional().nullable(),
  displayOrder: z.number().int().default(0),
});

function crud<S extends z.ZodTypeAny>(
  path: string,
  schema: S,
  model: {
    findMany: (a: unknown) => Promise<unknown>;
    create: (a: unknown) => Promise<unknown>;
    update: (a: unknown) => Promise<unknown>;
    delete: (a: unknown) => Promise<unknown>;
  },
  orderBy: unknown,
) {
  admin.get(`/${path}`, wrap(async (_req, res) => res.json({ items: await model.findMany({ orderBy }) })));

  admin.post(
    `/${path}`,
    wrap(async (req, res) => {
      const data = withUrl(schema.parse(req.body) as { imageKey?: string | null });
      res.status(201).json(await model.create({ data }));
    }),
  );

  admin.put(
    `/${path}/:id`,
    wrap(async (req, res) => {
      const data = withUrl(schema.parse(req.body) as { imageKey?: string | null });
      res.json(await model.update({ where: { id: req.params.id }, data }));
    }),
  );

  admin.delete(
    `/${path}/:id`,
    wrap(async (req, res) => {
      await model.delete({ where: { id: req.params.id } });
      res.json({ ok: true });
    }),
  );
}

crud('archive', archiveSchema, prisma.archive as never, [{ date: 'asc' }, { displayOrder: 'asc' }]);
crud('crew', crewSchema, prisma.crew as never, { displayOrder: 'asc' });
crud('characters', characterSchema, prisma.movieCharacter as never, { displayOrder: 'asc' });

admin.put(
  '/movie',
  wrap(async (req, res) => {
    const body = movieSchema.parse(req.body);
    const data = {
      ...body,
      posterUrl: body.posterKey ? publicUrl(body.posterKey) : null,
    };
    const existing = await prisma.movieInfo.findFirst();
    const saved = existing
      ? await prisma.movieInfo.update({ where: { id: existing.id }, data })
      : await prisma.movieInfo.create({ data });
    res.json(saved);
  }),
);

admin.get(
  '/diaries',
  wrap(async (req, res) => {
    const q = z
      .object({
        risk: z.enum(['none', 'elevated', 'crisis']).optional(),
        hidden: z.enum(['true', 'false']).optional(),
        take: z.coerce.number().min(1).max(100).default(50),
        cursor: z.string().optional(),
      })
      .parse(req.query);

    const items = await prisma.diary.findMany({
      where: {
        ...(q.risk ? { riskLevel: q.risk } : {}),
        ...(q.hidden ? { isHidden: q.hidden === 'true' } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: q.take + 1,
      ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
      select: {
        id: true, content: true, nickname: true, category: true, riskLevel: true,
        isHidden: true, likeCount: true, imageUrl: true, createdAt: true,
        _count: { select: { comments: true } },
      },
    });

    const hasMore = items.length > q.take;
    res.json({ items: items.slice(0, q.take), nextCursor: hasMore ? items[q.take - 1]!.id : null });
  }),
);

admin.patch(
  '/diaries/:id',
  wrap(async (req, res) => {
    const body = z.object({ isHidden: z.boolean().optional(), category: z.string().max(20).nullable().optional() }).parse(req.body);
    res.json(await prisma.diary.update({ where: { id: req.params.id }, data: body }));
  }),
);

admin.delete(
  '/diaries/:id',
  wrap(async (req, res) => {
    await prisma.diary.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  }),
);

admin.patch(
  '/comments/:id',
  wrap(async (req, res) => {
    const body = z.object({ isHidden: z.boolean() }).parse(req.body);
    res.json(await prisma.comment.update({ where: { id: req.params.id }, data: body }));
  }),
);

admin.get(
  '/chat-logs',
  wrap(async (req, res) => {
    const risk = z.enum(['none', 'elevated', 'crisis']).optional().parse(req.query.risk);
    const items = await prisma.chatLog.findMany({
      where: risk ? { riskLevel: risk } : {},
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    res.json({ items });
  }),
);

admin.use((_req, _res, next) => next(new HttpError(404, '존재하지 않는 관리자 경로입니다.')));
