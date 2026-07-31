import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../db.js';
import { getConsolation } from '../lib/claude.js';
import { guestId, hashSecret } from '../lib/guest.js';
import { publicUrl } from '../lib/r2.js';
import { HttpError, wrap } from '../middleware/error.js';

export const diaries = Router();

const writeLimit = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: '조금 천천히 작성해 주세요. 잠시 후 다시 시도할 수 있어요.' },
});

const interactLimit = rateLimit({ windowMs: 60 * 1000, limit: 40 });

const createSchema = z.object({
  content: z.string().trim().min(1, '내용을 입력해 주세요.').max(8000),
  nickname: z.string().trim().max(20).optional(),
  category: z.string().trim().max(20).optional(),
  password: z.string().min(4).max(64).optional(),
  imageKey: z.string().max(200).optional(),
  youtubeId: z.string().max(20).optional(),
});

const commentSchema = z.object({
  content: z.string().trim().min(1).max(1000),
  nickname: z.string().trim().max(20).optional(),
  parentId: z.string().max(40).optional(),
});

const listQuery = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(48).default(12),
  category: z.string().max(20).optional(),
});

const cardSelect = {
  id: true,
  content: true,
  nickname: true,
  category: true,
  imageUrl: true,
  youtubeId: true,
  likeCount: true,
  createdAt: true,
  _count: { select: { comments: true } },
} as const;

const toCard = (d: {
  content: string;
  _count: { comments: number };
} & Record<string, unknown>) => {
  const { _count, content, ...rest } = d;
  return {
    ...rest,
    excerpt: content.length > 120 ? `${content.slice(0, 120)}…` : content,
    commentCount: _count.comments,
  };
};

diaries.get(
  '/',
  wrap(async (req, res) => {
    const { cursor, limit, category } = listQuery.parse(req.query);
    const rows = await prisma.diary.findMany({
      where: { isHidden: false, isPublic: true, ...(category ? { category } : {}) },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: cardSelect,
    });
    const hasMore = rows.length > limit;
    res.json({
      items: rows.slice(0, limit).map(toCard),
      nextCursor: hasMore ? rows[limit - 1]!.id : null,
    });
  }),
);

diaries.get(
  '/categories',
  wrap(async (_req, res) => {
    const rows = await prisma.diary.groupBy({
      by: ['category'],
      where: { isHidden: false, isPublic: true, category: { not: null } },
      _count: { category: true },
      orderBy: { _count: { category: 'desc' } },
    });
    type CategoryRow = { category: string | null; _count: { category: number } };
    res.json(rows.map((r: CategoryRow) => ({ name: r.category!, count: r._count.category })));
  }),
);

diaries.get(
  '/:id',
  wrap(async (req, res) => {
    const gid = guestId(req, res);
    const diary = await prisma.diary.findFirst({
      where: { id: req.params.id, isHidden: false },
      select: {
        id: true,
        content: true,
        nickname: true,
        category: true,
        aiComment: true,
        imageUrl: true,
        youtubeId: true,
        likeCount: true,
        createdAt: true,
        comments: {
          where: { isHidden: false },
          orderBy: { createdAt: 'asc' },
          select: { id: true, nickname: true, content: true, parentId: true, createdAt: true },
        },
      },
    });
    if (!diary) throw new HttpError(404, '삭제되었거나 존재하지 않는 글입니다.');

    const [liked, bookmarked] = await Promise.all([
      prisma.diaryLike.findUnique({ where: { diaryId_guestId: { diaryId: diary.id, guestId: gid } } }),
      prisma.bookmark.findUnique({ where: { diaryId_guestId: { diaryId: diary.id, guestId: gid } } }),
    ]);

    res.json({ ...diary, liked: Boolean(liked), bookmarked: Boolean(bookmarked) });
  }),
);

diaries.post(
  '/',
  writeLimit,
  wrap(async (req, res) => {
    const body = createSchema.parse(req.body);
    const gid = guestId(req, res);
    const { reply, riskLevel } = await getConsolation(body.content);

    const diary = await prisma.diary.create({
      data: {
        content: body.content,
        nickname: body.nickname?.trim() || '익명',
        category: body.category || null,
        passwordHash: body.password ? hashSecret(body.password) : null,
        imageKey: body.imageKey || null,
        imageUrl: body.imageKey ? publicUrl(body.imageKey) : null,
        youtubeId: body.youtubeId || null,
        aiComment: reply || null,
        riskLevel,
        authorHash: hashSecret(gid),
      },
      select: { id: true, aiComment: true },
    });

    res.status(201).json({ ...diary, riskLevel });
  }),
);

diaries.post(
  '/:id/delete',
  wrap(async (req, res) => {
    const password = z.string().min(1).parse(req.body?.password);
    const diary = await prisma.diary.findUnique({
      where: { id: req.params.id },
      select: { id: true, passwordHash: true },
    });
    if (!diary) throw new HttpError(404, '존재하지 않는 글입니다.');
    if (!diary.passwordHash) throw new HttpError(400, '비밀번호가 설정되지 않은 글이라 삭제할 수 없어요.');
    if (diary.passwordHash !== hashSecret(password)) throw new HttpError(403, '비밀번호가 일치하지 않습니다.');

    await prisma.diary.delete({ where: { id: diary.id } });
    res.json({ ok: true });
  }),
);

diaries.post(
  '/:id/like',
  interactLimit,
  wrap(async (req, res) => {
    const gid = guestId(req, res);
    const diaryId = req.params.id;
    const existing = await prisma.diaryLike.findUnique({
      where: { diaryId_guestId: { diaryId, guestId: gid } },
    });

    if (existing) {
      const [, diary] = await prisma.$transaction([
        prisma.diaryLike.delete({ where: { id: existing.id } }),
        prisma.diary.update({ where: { id: diaryId }, data: { likeCount: { decrement: 1 } } }),
      ]);
      return res.json({ liked: false, likeCount: diary.likeCount });
    }

    const [, diary] = await prisma.$transaction([
      prisma.diaryLike.create({ data: { diaryId, guestId: gid } }),
      prisma.diary.update({ where: { id: diaryId }, data: { likeCount: { increment: 1 } } }),
    ]);
    res.json({ liked: true, likeCount: diary.likeCount });
  }),
);

diaries.post(
  '/:id/bookmark',
  interactLimit,
  wrap(async (req, res) => {
    const gid = guestId(req, res);
    const diaryId = req.params.id;
    const existing = await prisma.bookmark.findUnique({
      where: { diaryId_guestId: { diaryId, guestId: gid } },
    });
    if (existing) {
      await prisma.bookmark.delete({ where: { id: existing.id } });
      return res.json({ bookmarked: false });
    }
    await prisma.bookmark.create({ data: { diaryId, guestId: gid } });
    res.json({ bookmarked: true });
  }),
);

diaries.get(
  '/me/bookmarks',
  wrap(async (req, res) => {
    const gid = guestId(req, res);
    const rows = await prisma.bookmark.findMany({
      where: { guestId: gid, diary: { isHidden: false } },
      orderBy: { createdAt: 'desc' },
      take: 60,
      select: { diary: { select: cardSelect } },
    });
    type BookmarkRow = { diary: Parameters<typeof toCard>[0] };
    res.json({ items: rows.map((r: BookmarkRow) => toCard(r.diary)) });
  }),
);

diaries.post(
  '/:id/comments',
  interactLimit,
  wrap(async (req, res) => {
    const body = commentSchema.parse(req.body);
    const diary = await prisma.diary.findFirst({
      where: { id: req.params.id, isHidden: false },
      select: { id: true },
    });
    if (!diary) throw new HttpError(404, '존재하지 않는 글입니다.');

    const comment = await prisma.comment.create({
      data: {
        diaryId: diary.id,
        content: body.content,
        nickname: body.nickname?.trim() || '익명',
        parentId: body.parentId || null,
      },
      select: { id: true, nickname: true, content: true, parentId: true, createdAt: true },
    });
    res.status(201).json(comment);
  }),
);
