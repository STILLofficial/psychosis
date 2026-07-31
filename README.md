# 우리의 정신병 일지

다큐멘터리 〈우리의 정신병 일지〉 공식 웹사이트.

## 구조

```
apps/web    React 18 + TypeScript + Vite + R3F   → Vercel
apps/api    Node + Express + TypeScript + Prisma → Fly (nrt)
scripts     R2 에셋 업로드 / 레거시 DB 이관
assets-dist R2 로 올릴 원본 (git 제외)
```

DB 는 Neon Postgres, 오브젝트 스토리지는 Cloudflare R2.

## 개발

```bash
cd apps/api && npm install && npx prisma generate && npm run dev
cd apps/web && npm install && npm run dev
```

환경변수는 각 앱의 `.env.example` 참고.
