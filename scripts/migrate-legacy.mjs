import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { PrismaClient } from '@prisma/client';
import crypto from 'node:crypto';
import pg from 'pg';

const {
  LEGACY_DATABASE_URL,
  DATABASE_URL,
  R2_ACCOUNT_ID,
  R2_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY,
  R2_BUCKET,
  R2_PUBLIC_BASE,
  JWT_SECRET,
  DRY_RUN,
} = process.env;

for (const [k, v] of Object.entries({ LEGACY_DATABASE_URL, DATABASE_URL, R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_BASE, JWT_SECRET })) {
  if (!v) {
    console.error(`환경변수 ${k} 가 없습니다.`);
    process.exit(1);
  }
}

const dry = DRY_RUN === '1';
const legacy = new pg.Client({ connectionString: LEGACY_DATABASE_URL, ssl: { rejectUnauthorized: false } });
const prisma = new PrismaClient();
const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
});

const SNIFF = [
  [Buffer.from([0xff, 0xd8, 0xff]), 'image/jpeg', 'jpg'],
  [Buffer.from([0x89, 0x50, 0x4e, 0x47]), 'image/png', 'png'],
  [Buffer.from('GIF8'), 'image/gif', 'gif'],
];

function sniff(buf) {
  if (buf.length > 12 && buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') {
    return ['image/webp', 'webp'];
  }
  for (const [magic, mime, ext] of SNIFF) {
    if (buf.subarray(0, magic.length).equals(magic)) return [mime, ext];
  }
  return ['image/jpeg', 'jpg'];
}

const seen = new Map();
let uploaded = 0;
let skipped = 0;

async function toR2(base64, folder) {
  if (!base64) return null;
  const clean = String(base64).replace(/^data:[^;]+;base64,/, '').replace(/\s/g, '');
  if (clean.length < 64) return null;

  let buf;
  try {
    buf = Buffer.from(clean, 'base64');
  } catch {
    return null;
  }
  if (buf.length < 64) return null;

  const hash = crypto.createHash('sha256').update(buf).digest('hex');
  if (seen.has(hash)) {
    skipped += 1;
    return seen.get(hash);
  }

  const [mime, ext] = sniff(buf);
  const key = `${folder}/legacy/${hash.slice(0, 24)}.${ext}`;

  if (!dry) {
    await r2.send(new PutObjectCommand({
      Bucket: R2_BUCKET,
      Key: key,
      Body: buf,
      ContentType: mime,
      CacheControl: 'public, max-age=31536000, immutable',
    }));
  }

  uploaded += 1;
  console.log(`  ↑ ${key}  ${(buf.length / 1024).toFixed(0)}KB`);
  seen.set(hash, key);
  return key;
}

const url = (key) => (key ? `${R2_PUBLIC_BASE.replace(/\/$/, '')}/${key}` : null);
const hashSecret = (v) => crypto.createHmac('sha256', JWT_SECRET).update(String(v)).digest('hex');

async function rows(sql) {
  try {
    const res = await legacy.query(sql);
    return res.rows;
  } catch (e) {
    console.warn(`  (건너뜀) ${e.message}`);
    return [];
  }
}

async function main() {
  await legacy.connect();
  console.log(dry ? '=== DRY RUN (쓰기 없음) ===\n' : '=== 마이그레이션 시작 ===\n');

  console.log('[1/5] diary');
  const diaries = await rows('SELECT * FROM diary ORDER BY id ASC');
  const diaryIdMap = new Map();
  for (const d of diaries) {
    const key = await toR2(d.image, 'diary');
    if (dry) { diaryIdMap.set(d.id, 'dry'); continue; }
    const created = await prisma.diary.create({
      data: {
        content: d.content ?? '',
        nickname: d.nickname || '익명',
        category: d.category || null,
        passwordHash: d.password ? hashSecret(d.password) : null,
        isPublic: d.is_public ?? true,
        aiComment: d.ai_comment || null,
        imageKey: key,
        imageUrl: url(key),
        youtubeId: d.youtube_url ? String(d.youtube_url).split('/').pop() : null,
        likeCount: d.like_count ?? 0,
        createdAt: d.created_at ?? new Date(),
      },
      select: { id: true },
    });
    diaryIdMap.set(d.id, created.id);
  }
  console.log(`  diary ${diaries.length}건\n`);

  console.log('[2/5] comment');
  const comments = await rows('SELECT * FROM comment ORDER BY id ASC');
  const commentIdMap = new Map();
  for (const c of comments) {
    const diaryId = diaryIdMap.get(c.diary_id);
    if (!diaryId || dry) continue;
    const created = await prisma.comment.create({
      data: {
        diaryId,
        content: c.content ?? '',
        nickname: c.nickname || '익명',
        parentId: c.parent_id ? commentIdMap.get(c.parent_id) ?? null : null,
        createdAt: c.created_at ?? new Date(),
      },
      select: { id: true },
    });
    commentIdMap.set(c.id, created.id);
  }
  console.log(`  comment ${comments.length}건\n`);

  console.log('[3/5] archive');
  const archives = await rows('SELECT * FROM archive ORDER BY id ASC');
  for (const a of archives) {
    const key = await toR2(a.image_url, 'archive');
    if (dry) continue;
    await prisma.archive.create({
      data: {
        archiveType: a.archive_type ?? 'TIMELINE',
        title: a.title ?? '',
        content: a.content ?? null,
        date: a.date ?? null,
        person: a.person === 'JUEUN' || a.person === 'MOM' ? a.person : null,
        imageKey: key,
        imageUrl: url(key),
        youtubeId: a.video_url ? String(a.video_url).split('/').pop() : null,
      },
    });
  }
  console.log(`  archive ${archives.length}건\n`);

  console.log('[4/5] crew');
  const crews = await rows('SELECT * FROM crew ORDER BY display_order ASC NULLS LAST, id ASC');
  for (const c of crews) {
    const key = await toR2(c.image, 'crew');
    if (dry) continue;
    await prisma.crew.create({
      data: {
        name: c.name ?? '',
        role: c.role ?? '',
        bio: c.bio ?? null,
        imageKey: key,
        imageUrl: url(key),
        displayOrder: c.display_order ?? 0,
      },
    });
  }
  console.log(`  crew ${crews.length}건\n`);

  console.log('[5/5] movie');
  const infos = await rows('SELECT * FROM movie_info ORDER BY id ASC LIMIT 1');
  for (const m of infos) {
    const key = await toR2(m.poster_image, 'movie');
    if (dry) continue;
    await prisma.movieInfo.create({
      data: {
        logline: m.logline ?? null,
        directorNote: m.director_note ?? null,
        posterKey: key,
        posterUrl: url(key),
      },
    });
  }
  const chars = await rows('SELECT * FROM movie_character ORDER BY id ASC');
  for (const c of chars) {
    if (dry) continue;
    await prisma.movieCharacter.create({
      data: { name: c.name ?? '', description: c.description ?? null },
    });
  }
  console.log(`  movie_info ${infos.length}건 / character ${chars.length}건\n`);

  console.log(`이미지 R2 업로드 ${uploaded}건, 중복 재사용 ${skipped}건.`);
  console.log(dry ? 'DRY RUN 이라 아무것도 쓰지 않았습니다.' : '완료.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await legacy.end().catch(() => {});
    await prisma.$disconnect();
  });
