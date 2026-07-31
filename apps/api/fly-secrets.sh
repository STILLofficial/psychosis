#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

APP="psychosis-api"
DOMAIN="wearepsychopaths.cloud"

line() { printf '%s\n' "────────────────────────────────────────────"; }

ask() {
  local label="$1" def="${2:-}" ans=""
  if [ -n "$def" ]; then
    printf '  %s\n  [엔터 = %s]\n  > ' "$label" "$def" >&2
  else
    printf '  %s\n  > ' "$label" >&2
  fi
  read -r ans || true
  [ -z "$ans" ] && ans="$def"
  printf '%s' "$ans"
}

asksecret() {
  local label="$1" ans=""
  printf '  %s\n  > ' "$label" >&2
  read -rs ans || true
  printf '\n' >&2
  printf '%s' "$ans"
}

need() {
  if [ -z "$2" ]; then
    printf '\n[중단] %s 는 비워둘 수 없습니다.\n' "$1" >&2
    exit 1
  fi
}

command -v fly >/dev/null 2>&1 || { echo "[중단] fly 명령을 찾을 수 없습니다."; exit 1; }
command -v node >/dev/null 2>&1 || { echo "[중단] node 명령을 찾을 수 없습니다."; exit 1; }

if [ ! -d node_modules/bcryptjs ]; then
  echo "[중단] 이 폴더에서 먼저 'npm install' 을 실행해 주세요."
  exit 1
fi

if ! fly status --app "$APP" >/dev/null 2>&1; then
  echo "[중단] '$APP' 앱을 찾지 못했습니다. 'fly launch --no-deploy' 를 먼저 끝내 주세요."
  exit 1
fi

DEF_DB=""
if [ -f .env ]; then
  DEF_DB="$(sed -n 's/^DATABASE_URL=//p' .env | head -1 | sed 's/^"//; s/"$//')"
fi

DEF_JWT=""
if [ -f .env ]; then
  DEF_JWT="$(sed -n 's/^JWT_SECRET=//p' .env | head -1 | sed 's/^"//; s/"$//')"
fi

echo
line
echo "  psychosis-api 환경변수 설정"
echo "  엔터만 치면 대괄호 안 기본값이 들어갑니다."
line
echo

echo "[1/5] 데이터베이스"
DATABASE_URL="$(ask "Neon 연결 문자열 (postgres://... 로 시작)" "$DEF_DB")"
need DATABASE_URL "$DATABASE_URL"
echo

echo "[2/5] 관리자 계정"
ADMIN_USERNAME="$(ask "관리자 아이디" "admin")"
PW1="$(asksecret "관리자 비밀번호 (화면에 안 보입니다)")"
need "비밀번호" "$PW1"
PW2="$(asksecret "확인을 위해 한 번 더")"
if [ "$PW1" != "$PW2" ]; then
  echo "[중단] 두 비밀번호가 다릅니다."
  exit 1
fi
ADMIN_PASSWORD_HASH="$(node -e 'process.stdout.write(require("bcryptjs").hashSync(process.argv[1],10))' "$PW1")"
echo "  → 해시 생성 완료"
echo

echo "[3/5] 토큰 서명 키"
JWT_SECRET="$(ask "JWT_SECRET (엔터 = 새로 생성)" "$DEF_JWT")"
if [ -z "$JWT_SECRET" ]; then
  JWT_SECRET="$(node -e 'process.stdout.write(require("crypto").randomBytes(48).toString("base64url"))')"
  echo "  → 새로 생성했습니다"
fi
echo

echo "[4/5] Cloudflare R2"
R2_ACCOUNT_ID="$(ask "계정 ID" "8dddbc90a967791f30cc684ca3822f41")"
need R2_ACCOUNT_ID "$R2_ACCOUNT_ID"
R2_ACCESS_KEY_ID="$(ask "Access Key ID" "")"
need R2_ACCESS_KEY_ID "$R2_ACCESS_KEY_ID"
R2_SECRET_ACCESS_KEY="$(asksecret "Secret Access Key (화면에 안 보입니다)")"
need R2_SECRET_ACCESS_KEY "$R2_SECRET_ACCESS_KEY"
R2_BUCKET="$(ask "버킷 이름" "psychosis")"
R2_PUBLIC_BASE="$(ask "공개 도메인" "https://cdn.$DOMAIN")"
echo

echo "[5/5] Claude API (선택 — 엔터로 건너뛰면 AI 위로 기능만 꺼집니다)"
ANTHROPIC_API_KEY="$(asksecret "ANTHROPIC_API_KEY (sk-ant-... / 화면에 안 보입니다)")"
ANTHROPIC_MODEL="$(ask "모델 ID" "claude-sonnet-5")"
echo

line
echo "  적용 대상 : $APP"
echo "  DB        : ${DATABASE_URL:0:38}…"
echo "  관리자    : $ADMIN_USERNAME"
echo "  R2 버킷   : $R2_BUCKET → $R2_PUBLIC_BASE"
if [ -n "$ANTHROPIC_API_KEY" ]; then
  echo "  Claude    : $ANTHROPIC_MODEL"
else
  echo "  Claude    : 건너뜀"
fi
line
CONFIRM="$(ask "이대로 적용할까요? (y/n)" "y")"
case "$CONFIRM" in
  y|Y|yes|YES) ;;
  *) echo "취소했습니다."; exit 0 ;;
esac
echo

ARGS=()
ARGS+=("DATABASE_URL=$DATABASE_URL")
ARGS+=("CORS_ORIGINS=https://$DOMAIN,https://www.$DOMAIN")
ARGS+=("COOKIE_DOMAIN=.$DOMAIN")
ARGS+=("ADMIN_USERNAME=$ADMIN_USERNAME")
ARGS+=("ADMIN_PASSWORD_HASH=$ADMIN_PASSWORD_HASH")
ARGS+=("JWT_SECRET=$JWT_SECRET")
ARGS+=("R2_ACCOUNT_ID=$R2_ACCOUNT_ID")
ARGS+=("R2_ACCESS_KEY_ID=$R2_ACCESS_KEY_ID")
ARGS+=("R2_SECRET_ACCESS_KEY=$R2_SECRET_ACCESS_KEY")
ARGS+=("R2_BUCKET=$R2_BUCKET")
ARGS+=("R2_PUBLIC_BASE=$R2_PUBLIC_BASE")
ARGS+=("ANTHROPIC_MODEL=$ANTHROPIC_MODEL")
if [ -n "$ANTHROPIC_API_KEY" ]; then
  ARGS+=("ANTHROPIC_API_KEY=$ANTHROPIC_API_KEY")
fi

fly secrets set --app "$APP" --stage "${ARGS[@]}"

touch .env
if ! grep -q '^JWT_SECRET=' .env 2>/dev/null; then
  printf 'JWT_SECRET="%s"\n' "$JWT_SECRET" >> .env
fi

echo
line
echo "  완료. JWT_SECRET 을 .env 에 저장해 뒀습니다."
echo "  (레거시 데이터 이관 때 같은 값을 써야 해서요)"
line
echo
echo "  다음:"
echo "    fly deploy"
echo "    fly certs add api.$DOMAIN"
echo
