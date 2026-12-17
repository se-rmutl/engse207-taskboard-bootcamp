#!/usr/bin/env bash
# =====================================================================
# ระบบเบิกอะไหล่ · ตรวจพฤติกรรมของ API ด้วย curl (ใช้ตั้งแต่วันที่ 2)
# ---------------------------------------------------------------------
# ใช้ตอบคำถามเดียว: "ย้ายโค้ดแล้ว ระบบยังทำงานเหมือนเดิมไหม" (regression)
# รันก่อนย้าย จดจำนวน PASS · ย้ายเสร็จหนึ่ง route รันซ้ำ ต้องได้เท่าเดิม
#
# วิธีใช้ (ระบบต้องเปิดอยู่ · รันที่โฟลเดอร์ของรุ่นนี้)
#   bash tools/check/run.sh                                  ตรวจรุ่นนี้ (พอร์ตจาก .env หรือ .env.example)
#   BASE=http://localhost:3000 bash tools/check/run.sh       ตรวจระบบที่พอร์ตอื่น เช่น v1
#                                                            (v1 ไม่มีขอบบนของจำนวนเบิก กรณี 09 และ 12 จึงไม่ผ่าน)
#   QTY_MAX=20 bash tools/check/run.sh                       ตรวจเมื่อเปลี่ยนกฎจำนวนเบิกเป็น 1–20
#
# สร้างใบเบิกทดสอบของตัวเอง (ไลน์ CHECK) แล้วลบทิ้งตอนจบ ไม่แตะใบเบิกตัวอย่าง
# ยกเว้นใบที่จ่ายของแล้ว 1 ใบ ซึ่งลบไม่ได้ตามกฎของระบบ จึงเหลือไว้ และคลังของอะไหล่ที่จ่ายลดลง 1
# (รันกี่ครั้งก็ได้ · ล้างกลับเป็นข้อมูลตั้งต้นด้วย docker compose down -v แล้ว up)
# ตรวจ status code และค่าสำคัญใน body · ไม่ตรวจข้อความภาษาไทยทีละตัวอักษร
# ใช้แค่ bash + curl (macOS · WSL · Linux)
# =====================================================================

set -u

HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"

# ---------------------------------------------------------------------
# ค่าตั้ง
# ---------------------------------------------------------------------
read_port() {
  local f
  for f in "$ROOT/.env" "$ROOT/.env.example"; do
    if [ -f "$f" ]; then
      local p
      p="$(sed -n 's/^APP_PORT=\([0-9][0-9]*\).*/\1/p' "$f" | tail -1)"
      if [ -n "$p" ]; then echo "$p"; return; fi
    fi
  done
  echo 3002
}

BASE="${BASE:-http://localhost:$(read_port)}"
QTY_MAX="${QTY_MAX:-50}"
NO_SUCH_ID=999999

TMP="$(mktemp "${TMPDIR:-/tmp}/prcheck.XXXXXX")"
CREATED=""
PASS=0
FAIL=0
SKIP=0
CODE=""
BODY=""

# ---------------------------------------------------------------------
# ตัวช่วย
# ---------------------------------------------------------------------

# call METHOD PATH [JSON] → ตั้งค่า CODE และ BODY
call() {
  local method="$1" path="$2" data="${3-}"
  if [ -n "$data" ]; then
    CODE="$(curl -s -m 10 -o "$TMP" -w '%{http_code}' -X "$method" \
      -H 'Content-Type: application/json' --data "$data" "$BASE$path")"
  else
    CODE="$(curl -s -m 10 -o "$TMP" -w '%{http_code}' -X "$method" "$BASE$path")"
  fi
  BODY="$(cat "$TMP")"
}

# ค่าแรกของ field ตัวเลข เช่น first_num id
first_num() { printf '%s' "$BODY" | grep -o "\"$1\":[0-9]*" | head -1 | cut -d: -f2; }

# ค่าแรกของ field ข้อความ เช่น first_str status
first_str() { printf '%s' "$BODY" | grep -o "\"$1\":\"[^\"]*\"" | head -1 | cut -d'"' -f4; }

# id ของพนักงานคนแรกที่มีบทบาทนี้ (จาก BODY ของ GET /api/staff)
staff_with_role() {
  printf '%s' "$BODY" | grep -o "\"id\":[0-9]*,\"name\":\"[^\"]*\",\"role\":\"$1\"" | head -1 | cut -d, -f1 | cut -d: -f2
}

# บรรทัด "id คงเหลือ" ของอะไหล่ทุกรายการ (จาก BODY ของ GET /api/parts)
parts_stock() {
  printf '%s' "$BODY" | grep -o '"id":[0-9]*,"code":"[^"]*","name":"[^"]*","unit":"[^"]*","stock":[0-9]*' \
    | sed 's/^"id":\([0-9]*\),.*"stock":\([0-9]*\)$/\1 \2/'
}

# คงเหลือของอะไหล่ id นี้ (เรียก API ใหม่)
stock_of() { call GET /api/parts; parts_stock | awk -v id="$1" '$1 == id { print $2 }'; }

# check "ชื่อกรณี" เงื่อนไขที่เป็นจริง/เท็จ (ส่วนที่เหลือของบรรทัดเป็นคำสั่ง test)
check() {
  local name="$1"; shift
  if "$@"; then
    PASS=$((PASS + 1)); printf '  PASS  %s\n' "$name"
  else
    FAIL=$((FAIL + 1)); printf '  FAIL  %s\n        ได้ %s · %s\n' "$name" "$CODE" "$(printf '%s' "$BODY" | head -c 160)"
  fi
}

skip() { SKIP=$((SKIP + 1)); printf '  SKIP  %s\n        (%s)\n' "$1" "$2"; }

remember() { [ -n "$1" ] && CREATED="$CREATED $1"; }

cleanup() {
  local id
  for id in $CREATED; do
    # ใบที่จ่ายแล้วลบไม่ได้ (กฎของระบบ) ระบบตอบ 400 และใบนั้นเหลืออยู่
    curl -s -m 10 -o /dev/null -X DELETE "$BASE/api/requisitions/$id"
  done
  rm -f "$TMP"
}
trap cleanup EXIT

# new_req PART QTY [LINE] → สร้างใบเบิก ตั้งค่า CODE BODY และจำ id ไว้ลบตอนจบ
new_req() {
  local line="${3-CHECK}"
  call POST /api/requisitions "{\"partId\":${1:-0},\"qty\":$2,\"line\":\"$line\",\"requesterId\":${TECH_ID:-0}}"
  remember "$(first_num id)"
}

# ---------------------------------------------------------------------
# เริ่มตรวจ
# ---------------------------------------------------------------------
printf 'ระบบเบิกอะไหล่ · ตรวจพฤติกรรม API\n'
printf 'ระบบ %s · กฎจำนวนเบิก 1–%s\n' "$BASE" "$QTY_MAX"

call GET /api/health
if [ "$CODE" = "000" ]; then
  printf '\nติดต่อ %s ไม่ได้ · เปิดระบบหรือยัง (docker compose ps) · พอร์ตตรงกับ .env ไหม\n' "$BASE"
  exit 2
fi

printf '\nระบบและการอ่านข้อมูล\n'
check "01 GET /api/health → 200 (app และ db พร้อม)" [ "$CODE" = "200" ]

call GET /api/staff
TECH_ID="$(staff_with_role technician)"
LEAD_ID="$(staff_with_role leader)"
check "02 GET /api/staff → 200 มีช่างและหัวหน้ากะ" [ "$CODE" = "200" -a -n "$TECH_ID" -a -n "$LEAD_ID" ]

call GET /api/parts
# อะไหล่ที่คงเหลือมากที่สุด ใช้ทดลองจ่ายของ · น้อยที่สุด ใช้ทดลองคงเหลือไม่พอ
BIG="$(parts_stock | sort -k2 -n | tail -1)"
SMALL="$(parts_stock | sort -k2 -n | head -1)"
BIG_ID="${BIG%% *}"; BIG_STOCK="${BIG##* }"
SMALL_ID="${SMALL%% *}"; SMALL_STOCK="${SMALL##* }"
check "03 GET /api/parts → 200 มีอะไหล่ในคลัง" [ "$CODE" = "200" -a -n "$BIG_ID" ]

call GET /api/requisitions
check "04 GET /api/requisitions → 200 (รายการใบเบิก)" [ "$CODE" = "200" -a "${BODY:0:1}" = "[" ]

printf '\nสร้างใบเบิก · POST /api/requisitions\n'
new_req "$BIG_ID" 1
REQ_A="$(first_num id)"
check "05 สร้างใบเบิกปกติ จำนวน 1 → 201 สถานะ pending" [ "$CODE" = "201" -a -n "$REQ_A" -a "$(first_str status)" = "pending" ]

new_req "$BIG_ID" 0
check "06 จำนวน 0 (น้อยกว่ากฎ) → 400" [ "$CODE" = "400" ]

new_req "$BIG_ID" 1.5
check "07 จำนวน 1.5 (ไม่ใช่จำนวนเต็ม) → 400" [ "$CODE" = "400" ]

new_req "$BIG_ID" "$QTY_MAX"
REQ_B="$(first_num id)"
check "08 จำนวน $QTY_MAX (ขอบบน) → 201" [ "$CODE" = "201" -a -n "$REQ_B" ]

new_req "$BIG_ID" $((QTY_MAX + 1))
check "09 จำนวน $((QTY_MAX + 1)) (มากกว่ากฎ) → 400" [ "$CODE" = "400" ]

new_req "$BIG_ID" 1 "   "
check "10 ไม่ระบุไลน์ → 400" [ "$CODE" = "400" ]

printf '\nแก้จำนวน · PATCH /api/requisitions/:id\n'
call PATCH "/api/requisitions/${REQ_B:-0}" '{"qty":2}'
check "11 แก้จำนวนใบที่รออนุมัติ → 200 ได้จำนวนใหม่" [ "$CODE" = "200" -a "$(first_num qty)" = "2" ]

call PATCH "/api/requisitions/${REQ_B:-0}" "{\"qty\":$((QTY_MAX + 1))}"
check "12 แก้จำนวนให้มากกว่ากฎ → 400" [ "$CODE" = "400" ]

call PATCH "/api/requisitions/$NO_SUCH_ID" '{"qty":2}'
check "13 แก้ใบเบิกที่ไม่มี → 404" [ "$CODE" = "404" ]

printf '\nเปลี่ยนสถานะ · PATCH /api/requisitions/:id/status\n'
call PATCH "/api/requisitions/${REQ_A:-0}/status" '{"status":"approved"}'
check "14 อนุมัติโดยไม่ระบุผู้อนุมัติ → 400" [ "$CODE" = "400" ]

call PATCH "/api/requisitions/${REQ_A:-0}/status" '{"status":"issued"}'
check "15 จ่ายของใบที่ยังไม่อนุมัติ → 400" [ "$CODE" = "400" ]

call PATCH "/api/requisitions/${REQ_A:-0}/status" "{\"status\":\"approved\",\"approverId\":${LEAD_ID:-0}}"
check "16 อนุมัติพร้อมผู้อนุมัติ → 200 สถานะ approved" [ "$CODE" = "200" -a "$(first_str status)" = "approved" ]

call PATCH "/api/requisitions/${REQ_A:-0}" '{"qty":3}'
check "17 แก้จำนวนใบที่อนุมัติแล้ว → 400" [ "$CODE" = "400" ]

call PATCH "/api/requisitions/${REQ_A:-0}/status" '{"status":"issued"}'
ISSUE_CODE="$CODE"; ISSUE_STATUS="$(first_str status)"
AFTER="$(stock_of "$BIG_ID")"
CODE="$ISSUE_CODE"
check "18 จ่ายของใบที่อนุมัติแล้ว → 200 สถานะ issued และคลังลด 1 (${BIG_STOCK:-?} → ${AFTER:-?})" \
  [ "$ISSUE_CODE" = "200" -a "$ISSUE_STATUS" = "issued" -a "${AFTER:-x}" = "$((${BIG_STOCK:-0} - 1))" ]

NEED=$((${SMALL_STOCK:-0} + 1))
if [ -n "$SMALL_ID" ] && [ "$NEED" -le "$QTY_MAX" ]; then
  new_req "$SMALL_ID" "$NEED"
  REQ_C="$(first_num id)"
  call PATCH "/api/requisitions/${REQ_C:-0}/status" "{\"status\":\"approved\",\"approverId\":${LEAD_ID:-0}}"
  call PATCH "/api/requisitions/${REQ_C:-0}/status" '{"status":"issued"}'
  C_CODE="$CODE"
  C_AFTER="$(stock_of "$SMALL_ID")"
  CODE="$C_CODE"
  check "19 จ่ายของเกินคงเหลือ (ขอ $NEED เหลือ ${SMALL_STOCK}) → 400 และคลังไม่เปลี่ยน" \
    [ "$C_CODE" = "400" -a "${C_AFTER:-x}" = "$SMALL_STOCK" ]
else
  skip "19 จ่ายของเกินคงเหลือ" "ไม่มีอะไหล่ที่คงเหลือน้อยกว่า $QTY_MAX"
fi

call PATCH "/api/requisitions/$NO_SUCH_ID/status" '{"status":"approved"}'
check "20 เปลี่ยนสถานะใบเบิกที่ไม่มี → 404" [ "$CODE" = "404" ]

call PATCH "/api/requisitions/${REQ_A:-0}/status" '{"status":"pending"}'
check "21 เปลี่ยนสถานะใบที่จ่ายแล้ว → 400" [ "$CODE" = "400" ]

printf '\nลบใบเบิก · DELETE /api/requisitions/:id\n'
call DELETE "/api/requisitions/${REQ_A:-0}"
check "22 ลบใบที่จ่ายแล้ว → 400" [ "$CODE" = "400" ]

call DELETE "/api/requisitions/${REQ_B:-0}"
check "23 ลบใบที่รออนุมัติ → 204" [ "$CODE" = "204" ]

call DELETE "/api/requisitions/$NO_SUCH_ID"
check "24 ลบใบเบิกที่ไม่มี → 404" [ "$CODE" = "404" ]

printf '\nสรุปการเบิก · GET /api/summary\n'
call GET /api/summary
check "25 GET /api/summary → 200 มีจำนวนใบเบิกแต่ละสถานะ" [ "$CODE" = "200" -a -n "$(printf '%s' "$BODY" | grep -o '"counts":{"pending":[0-9]*')" ]

TOTAL=$((PASS + FAIL))
printf '\nผล: PASS %d/%d' "$PASS" "$TOTAL"
[ "$SKIP" -gt 0 ] && printf ' · SKIP %d' "$SKIP"
if [ "$FAIL" -eq 0 ]; then printf ' · ผ่านทุกกรณี\n'; exit 0; fi
printf ' · FAIL %d กรณี (ดูบรรทัด FAIL ด้านบน แล้วไล่ใน docker compose logs -f app)\n' "$FAIL"
exit 1
