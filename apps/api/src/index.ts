import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { connectDb, prisma } from './db.js';
import { corsOrigins, env } from './env.js';
import { errorHandler, notFound } from './middleware/error.js';
import { admin } from './routes/admin.js';
import { auth } from './routes/auth.js';
import { chatRouter } from './routes/chat.js';
import { content } from './routes/content.js';
import { diaries } from './routes/diaries.js';
import { uploads } from './routes/uploads.js';

const app = express();

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true);
      const ok = corsOrigins.some((allowed) =>
        allowed.startsWith('*.')
          ? origin.endsWith(allowed.slice(1))
          : origin === allowed,
      );
      cb(ok ? null : new Error('CORS 차단'), ok);
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: '256kb' }));
app.use(cookieParser());

app.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true, uptime: process.uptime() });
  } catch {
    res.status(503).json({ ok: false });
  }
});

app.use('/api/diaries', diaries);
app.use('/api/content', content);
app.use('/api/chat', chatRouter);
app.use('/api/uploads', uploads);
app.use('/api/auth', auth);
app.use('/api/admin', admin);

app.use(notFound);
app.use(errorHandler);

const server = app.listen(env.PORT, '0.0.0.0', async () => {
  await connectDb();
  console.log(`api listening on :${env.PORT} [${env.NODE_ENV}]`);
});

for (const sig of ['SIGTERM', 'SIGINT'] as const) {
  process.on(sig, () => {
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  });
}
