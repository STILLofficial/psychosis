import { S3Client, PutObjectCommand, HeadBucketCommand } from '@aws-sdk/client-s3';
import fs from 'node:fs';
import path from 'node:path';

const {
  R2_ACCOUNT_ID,
  R2_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY,
  R2_BUCKET,
} = process.env;

const missing = Object.entries({ R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET })
  .filter(([, v]) => !v)
  .map(([k]) => k);

if (missing.length) {
  console.error(`환경변수가 없습니다: ${missing.join(', ')}`);
  process.exit(1);
}

if (!/^[0-9a-f]{32}$/i.test(R2_ACCOUNT_ID)) {
  console.error(`R2_ACCOUNT_ID 형식이 이상합니다.`);
  console.error(`  받은 값 : ${R2_ACCOUNT_ID}  (${R2_ACCOUNT_ID.length}자)`);
  console.error(`  기대 값 : 소문자 16진수 32자`);
  console.error(`Cloudflare R2 개요 화면의 Account ID 를 복사 버튼으로 붙여넣어 주세요.`);
  process.exit(1);
}

const endpoint = `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;

const r2 = new S3Client({
  region: 'auto',
  endpoint,
  credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
  maxAttempts: 4,
});

function explain(err) {
  const code = err?.code ?? err?.name ?? '';
  if (code === 'EPROTO' || code === 'ENOTFOUND' || code === 'ERR_TLS_CERT_ALTNAME_INVALID') {
    return `엔드포인트에 붙지 못했습니다 → ${endpoint}\n계정 ID(R2_ACCOUNT_ID)가 틀렸을 가능성이 가장 큽니다.`;
  }
  if (code === 'InvalidAccessKeyId' || code === 'SignatureDoesNotMatch') {
    return `액세스 키 또는 시크릿 키가 맞지 않습니다. R2 → Manage API Tokens 에서 다시 발급받아 주세요.`;
  }
  if (code === 'NoSuchBucket' || code === 'NotFound') {
    return `버킷 '${R2_BUCKET}' 을 찾지 못했습니다. 이름과 토큰 권한(Object Read & Write) 을 확인해 주세요.`;
  }
  if (code === 'AccessDenied' || code === 'Forbidden') {
    return `권한이 없습니다. API 토큰이 '${R2_BUCKET}' 버킷에 Object Read & Write 로 발급됐는지 확인해 주세요.`;
  }
  return `${code}: ${err?.message ?? err}`;
}

const MIME = {
  '.glb': 'model/gltf-binary',
  '.opus': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
};

const ROOT = path.resolve(process.argv[2] ?? './assets-dist');

function walk(dir, base = '') {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    const rel = base ? `${base}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...walk(abs, rel));
    else if (!entry.name.startsWith('.')) out.push({ abs, key: rel });
  }
  return out;
}

if (!fs.existsSync(ROOT)) {
  console.error(`${ROOT} 폴더가 없습니다.`);
  process.exit(1);
}

const files = walk(ROOT);
if (!files.length) {
  console.error(`${ROOT} 안에 올릴 파일이 없어요.`);
  process.exit(1);
}

const totalMB = files.reduce((n, f) => n + fs.statSync(f.abs).size, 0) / 1048576;

console.log(`엔드포인트 : ${endpoint}`);
console.log(`버킷       : ${R2_BUCKET}`);
console.log(`대상       : ${files.length}개, ${totalMB.toFixed(1)}MB\n`);

try {
  await r2.send(new HeadBucketCommand({ Bucket: R2_BUCKET }));
} catch (err) {
  console.error(`연결 확인 실패\n${explain(err)}`);
  process.exit(1);
}

const CONCURRENCY = 4;
let cursor = 0;
let done = 0;
const failed = [];

async function worker() {
  while (cursor < files.length) {
    const { abs, key } = files[cursor++];
    const ext = path.extname(abs).toLowerCase();
    try {
      const body = fs.readFileSync(abs);
      await r2.send(
        new PutObjectCommand({
          Bucket: R2_BUCKET,
          Key: key,
          Body: body,
          ContentType: MIME[ext] ?? 'application/octet-stream',
          CacheControl: 'public, max-age=31536000, immutable',
        }),
      );
      done += 1;
      console.log(`[${String(done).padStart(2, ' ')}/${files.length}] ${key}  ${(body.length / 1048576).toFixed(2)}MB`);
    } catch (err) {
      failed.push({ key, reason: explain(err) });
      console.error(`[실패] ${key} — ${explain(err)}`);
    }
  }
}

await Promise.all(Array.from({ length: Math.min(CONCURRENCY, files.length) }, worker));

if (failed.length) {
  console.error(`\n${failed.length}개 실패. 다시 실행하면 성공한 것들은 덮어쓰기만 됩니다.`);
  process.exit(1);
}

console.log(`\n완료. ${done}개 업로드.`);
console.log(`확인 → https://cdn.wearepsychopaths.cloud/models/jueun.glb`);
