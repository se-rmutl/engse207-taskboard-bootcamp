#!/usr/bin/env bash
# =====================================================================
# ระบบเบิกอะไหล่ · รับโค้ดรุ่นใหม่เข้า repo ทีม (ENGSE207 SEC 3)
# ---------------------------------------------------------------------
# รันที่โฟลเดอร์ราก repo ทีม:
#   B=https://raw.githubusercontent.com/se-rmutl/engse207-taskboard-bootcamp/main/tools/take.sh
#   curl -fsSL $B | bash -s d2               วันที่ 2: ย้าย v1 ที่รากเข้า v1-monolith/ แล้วสร้าง v2-layered/
#   curl -fsSL $B | bash -s d3               วันที่ 3: สร้าง v3-ntier/
#   curl -fsSL $B | bash -s -- --reset d2    กู้คืน: เขียนทับโฟลเดอร์ของรุ่นนั้นด้วย starter (ถามยืนยันก่อน)
#
# ทำอะไร: ดาวน์โหลด branch นั้นจาก repo กลาง · อ่านไฟล์ .taskboard ว่าโค้ดไปโฟลเดอร์ไหน
#         · คัดลอกลงโฟลเดอร์นั้น · git add แล้ว commit ให้ (ยังไม่ push)
# ไม่แตะ: README.md .gitignore docs/ individual/ templates/ และโฟลเดอร์รุ่นอื่น
# ใช้แค่ bash curl tar git (macOS · WSL · Linux)
# =====================================================================

set -euo pipefail

REPO="${TB_REPO:-se-rmutl/engse207-taskboard-bootcamp}"

say()  { printf '%s\n' "$*"; }
fail() { printf 'หยุด: %s\n' "$*" >&2; exit 1; }

RESET=0
BRANCH=""
for a in "$@"; do
  case "$a" in
    --reset) RESET=1 ;;
    -h|--help) sed -n '2,15p' "$0" 2>/dev/null || true; exit 0 ;;
    -*) fail "ไม่รู้จักตัวเลือก $a" ;;
    *) BRANCH="$a" ;;
  esac
done
[ -n "$BRANCH" ] || fail "ต้องบอกชื่อ branch เช่น d2 หรือ d3"
case "$BRANCH" in *[!a-z0-9-]*) fail "ชื่อ branch ไม่ถูกต้อง: $BRANCH" ;; esac

# ---- 1) ต้องอยู่ที่ราก repo ทีม และไม่มีงานค้างที่ยังไม่ commit ----
command -v git >/dev/null || fail "ไม่พบ git"
TOP="$(git rev-parse --show-toplevel 2>/dev/null)" || fail "ไม่ได้อยู่ใน repo ของ Git (cd เข้าโฟลเดอร์ repo ทีมก่อน)"
[ "$(cd "$TOP" && pwd -P)" = "$(pwd -P)" ] || fail "ให้รันที่โฟลเดอร์ราก repo ทีม: cd \"$TOP\""
if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  git status --short --untracked-files=no
  fail "มีไฟล์ที่แก้แล้วยังไม่ commit ให้ commit (หรือ git restore) ก่อน แล้วรันใหม่"
fi

# ---- 2) ดาวน์โหลด branch ----
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
if [ -n "${TB_TARBALL:-}" ]; then
  tar -xzf "$TB_TARBALL" -C "$TMP" --strip-components=1
else
  say "ดาวน์โหลด $REPO branch $BRANCH ..."
  curl -fsSL "https://github.com/$REPO/archive/refs/heads/$BRANCH.tar.gz" \
    | tar -xz -C "$TMP" --strip-components=1 \
    || fail "ดาวน์โหลดไม่ได้ ตรวจชื่อ branch ($BRANCH) และอินเทอร์เน็ต"
fi
[ -f "$TMP/.taskboard" ] || fail "branch $BRANCH ไม่มีไฟล์ .taskboard (ไม่ใช่ branch ที่รับเข้า repo ทีมได้)"
FOLDER="$(sed -n 's/^folder=//p' "$TMP/.taskboard" | head -1 | tr -d '\r')"
case "$FOLDER" in ''|*/*|.*) fail "ไฟล์ .taskboard ไม่ถูกต้อง" ;; esac

# ---- 3) ครั้งแรก: ย้าย v1 ที่รากเข้า v1-monolith/ ----
MOVED=0
if [ -f app/server.js ] && [ -f docker-compose.yml ] && [ ! -e v1-monolith ] && [ "$FOLDER" != "v1-monolith" ]; then
  say "ย้ายโค้ด v1 ที่รากเข้า v1-monolith/ (ประวัติ commit ไม่หาย ดูได้ด้วย git log --follow)"
  mkdir v1-monolith
  for f in docker-compose.yml .env.example RUN.md .taskboard app db; do
    [ -e "$f" ] || continue
    if git ls-files --error-unmatch "$f" >/dev/null 2>&1; then git mv "$f" v1-monolith/; else mv "$f" v1-monolith/; fi
  done
  [ -f .env ] && mv .env v1-monolith/.env
  MOVED=1
fi

# ---- 4) คัดลอกลงโฟลเดอร์ของรุ่นนั้น ----
if [ -e "$FOLDER" ]; then
  [ "$RESET" = 1 ] || fail "มีโฟลเดอร์ $FOLDER/ อยู่แล้ว ถ้าต้องการกู้คืนเป็น starter ให้ใช้ --reset"
  printf 'จะเขียนทับ %s/ ด้วย starter ของ %s งานที่ทีมทำในโฟลเดอร์นี้จะหายจาก commit ถัดไป (ยังย้อนดูได้ใน git log) ยืนยัน? พิมพ์ yes: ' "$FOLDER"
  ANS=""
  read -r ANS < /dev/tty || true
  [ "$ANS" = "yes" ] || fail "ยกเลิก ไม่ได้แก้อะไร"
  [ -f "$FOLDER/.env" ] && cp "$FOLDER/.env" "$TMP/.env.keep"
  git rm -r -q "$FOLDER"
  rm -rf "$FOLDER"
fi
mkdir -p "$FOLDER"
rm -f "$TMP/README.md" "$TMP/.gitignore" "$TMP/.gitattributes"
[ -f "$TMP/.env.keep" ] && mv "$TMP/.env.keep" "$FOLDER/.env"
cp -R "$TMP/." "$FOLDER/"
git add -A -- "$FOLDER"
[ "$MOVED" = 1 ] && git add -A -- v1-monolith

if [ "$RESET" = 1 ]; then MSG="reset: $FOLDER/ กลับเป็น starter ของ $BRANCH"; else MSG="take: $BRANCH → $FOLDER/ (starter จาก engse207-taskboard-bootcamp)"; fi
[ "$MOVED" = 1 ] && MSG="$MSG · ย้าย v1 เข้า v1-monolith/"
git commit -q -m "$MSG"

say ""
say "เสร็จ: $MSG"
say "ต่อไป:"
[ "$MOVED" = 1 ] && say "  - v1 อยู่ใน v1-monolith/ แล้ว ถ้ายังเปิดระบบ v1 จากที่รากอยู่ ให้ปิดด้วย docker stop หรือ Docker Desktop"
say "  - cd $FOLDER && docker compose up -d --build   (port และวิธีรันอยู่ใน $FOLDER/RUN.md)"
say "  - git push"
