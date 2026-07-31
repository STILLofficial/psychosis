import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { wrap } from '../middleware/error.js';

export const content = Router();

content.get(
  '/movie',
  wrap(async (_req, res) => {
    const [info, characters] = await Promise.all([
      prisma.movieInfo.findFirst({ orderBy: { updatedAt: 'desc' } }),
      prisma.movieCharacter.findMany({ orderBy: { displayOrder: 'asc' } }),
    ]);
    res.json({ info, characters });
  }),
);

content.get(
  '/crew',
  wrap(async (_req, res) => {
    const crews = await prisma.crew.findMany({ orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }] });
    res.json({ items: crews });
  }),
);

content.get(
  '/archive',
  wrap(async (req, res) => {
    const type = z.enum(['TIMELINE', 'GALLERY', 'VIDEO']).optional().parse(req.query.type);
    if (type) {
      const items = await prisma.archive.findMany({
        where: { archiveType: type },
        orderBy: type === 'VIDEO' ? { date: 'desc' } : [{ date: 'asc' }, { displayOrder: 'asc' }],
      });
      return res.json({ items });
    }
    const [timeline, gallery, video] = await Promise.all([
      prisma.archive.findMany({ where: { archiveType: 'TIMELINE' }, orderBy: [{ date: 'asc' }, { displayOrder: 'asc' }] }),
      prisma.archive.findMany({ where: { archiveType: 'GALLERY' }, orderBy: [{ date: 'desc' }, { displayOrder: 'asc' }] }),
      prisma.archive.findMany({ where: { archiveType: 'VIDEO' }, orderBy: { date: 'desc' } }),
    ]);
    res.json({ timeline, gallery, video });
  }),
);

content.get(
  '/my-diary',
  wrap(async (_req, res) => {
    const rows = await prisma.archive.findMany({
      where: { archiveType: 'TIMELINE' },
      orderBy: [{ date: 'asc' }, { displayOrder: 'asc' }],
    });
    type TimelineRow = { person: 'JUEUN' | 'MOM' | null };
    res.json({
      jueun: rows.filter((r: TimelineRow) => r.person === 'JUEUN'),
      mom: rows.filter((r: TimelineRow) => r.person === 'MOM'),
      shared: rows.filter((r: TimelineRow) => r.person === null),
    });
  }),
);
