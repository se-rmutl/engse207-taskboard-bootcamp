# ระบบเบิกอะไหล่ · วิธีรันและแผนที่โค้ด (รุ่น v1 Monolith)

ไฟล์นี้มากับโค้ดที่คัดลอกเข้า repo ทีม ใช้ตั้งแต่วันที่ 1 ของ ENGSE207 SEC 3 · ข้อมูลในระบบเป็นข้อมูลสมมติทั้งหมด

## 1. ในโฟลเดอร์มีอะไร

```
docker-compose.yml   สั่งรัน 2 container: app และ db
.env.example         ค่าตั้งต้น คัดลอกเป็น .env ถ้าต้องการแก้ (ไฟล์ .env ไม่ขึ้น Git)
app/
  server.js          แอปทั้งหมดอยู่ในไฟล์นี้: เสิร์ฟหน้าเว็บ + API + กฎการเบิก + SQL
  public/
    index.html       หน้าเว็บ
    app.js           โค้ดฝั่งเบราว์เซอร์: event → fetch → render
    style.css
  Dockerfile         วิธีสร้าง image ของ app
  package.json       dependency: express, pg, nodemon
db/
  init/01-schema.sql ตาราง staff (พนักงาน) parts (อะไหล่) requisitions (ใบเบิก)
  init/02-seed.sql   ข้อมูลสมมติ พนักงาน 5 คน อะไหล่ 6 รายการ ใบเบิก 5 ใบ
```

## 2. รันครั้งแรก

ต้องเปิด Docker Desktop ก่อน (Windows ใช้เทอร์มินัล Ubuntu/WSL 2 · macOS ใช้ Terminal) แล้วอยู่ที่โฟลเดอร์ repo ทีม

```bash
docker compose up -d --build     # ครั้งแรกจะดาวน์โหลดและสร้าง image ใช้เวลา 2–5 นาที
docker compose ps                # ต้องเห็น app และ db สถานะ running (db มี healthy)
```

เปิดเบราว์เซอร์ที่ http://localhost:3000 ต้องเห็นบอร์ด 3 คอลัมน์ (รออนุมัติ · อนุมัติแล้ว รอจ่าย · จ่ายแล้ว) และตารางคลังอะไหล่

ตรวจสุขภาพระบบ: http://localhost:3000/api/health ต้องได้ `{"app":"ok","db":"ok",...}`

## 3. คำสั่งที่ใช้บ่อย

| คำสั่ง | ใช้เมื่อ |
|---|---|
| `docker compose up -d` | เปิดระบบ (ทำงานเบื้องหลัง) |
| `docker compose ps` | ดูว่า container ไหนทำงาน และเปิดพอร์ตอะไร |
| `docker compose logs -f app` | ดู log ของแอปแบบสด กด Ctrl+C เพื่อออก (แอปยังทำงานต่อ) |
| `docker compose stop db` · `docker compose start db` | หยุดและเปิดฐานข้อมูล (ใช้ทดลองว่าระบบทำอย่างไรเมื่อฐานข้อมูลหยุด) |
| `docker compose down` | ปิดระบบ ข้อมูลยังอยู่ใน volume |
| `docker compose down -v` | ปิดระบบและ **ล้างข้อมูลทั้งหมด** กลับเป็นข้อมูลตั้งต้นเมื่อ up ครั้งถัดไป |
| `docker compose up -d --build` | สร้าง image ใหม่ เมื่อแก้ `package.json` หรือ `Dockerfile` |
| `docker compose exec db psql -U partsreq -d partsreq` | เข้าไปดูข้อมูลในฐานข้อมูล พิมพ์ `\q` เพื่อออก |

ตัวอย่างคำสั่ง SQL ใน psql:

```sql
SELECT id, part_id, qty, status, approver_id FROM requisitions ORDER BY id;
SELECT code, name, stock, reorder_point FROM parts;
```

## 4. แผนที่โค้ด: คำขอ "สร้างใบเบิก" วิ่งผ่านตรงไหน

```
เบราว์เซอร์                                       เซิร์ฟเวอร์ (process เดียว)              PostgreSQL
public/app.js                                    server.js
 ส่วน D  submit ฟอร์ม (event)
 ส่วน B  api.createRequisition() → fetch ── POST /api/requisitions ──►  ส่วน 5.2  ตรวจกฎจำนวน
                                                                         INSERT INTO requisitions ──► ตาราง requisitions
 ส่วน C  reload() → renderBoard()   ◄── 201 + JSON ──────────           res.status(201).json()
         หรือแสดง error ใต้ฟอร์ม   ◄── 400 {"error": ...}
```

ใน `server.js` แต่ละส่วนมีหัวข้อกำกับ เช่น `ส่วนที่ 5 · API ใบเบิก (requisitions)` ใช้ค้นหาได้เร็ว

## 5. API ทั้งหมดของ v1

| Method | URL | ทำอะไร | ผลที่ตอบ |
|---|---|---|---|
| GET | `/api/health` | ตรวจว่าแอปและฐานข้อมูลพร้อม | 200 หรือ 503 |
| GET | `/api/staff` | รายชื่อพนักงาน (ช่าง หัวหน้ากะ สโตร์) | 200 |
| GET | `/api/parts` | อะไหล่และยอดคงเหลือ | 200 |
| GET | `/api/requisitions` | ใบเบิกทั้งหมด พร้อมชื่ออะไหล่ ผู้เบิก ผู้อนุมัติ | 200 |
| POST | `/api/requisitions` | สร้างใบเบิก `{ "partId": 1, "qty": 2, "line": "ไลน์ A · เครื่อง SMT", "requesterId": 1 }` | 201 · 400 |
| PATCH | `/api/requisitions/:id` | แก้จำนวน `{ "qty": 3 }` (เฉพาะใบที่รออนุมัติ) | 200 · 400 · 404 |
| PATCH | `/api/requisitions/:id/status` | เปลี่ยนสถานะ `{ "status": "approved", "approverId": 3 }` · `{ "status": "issued" }` · `{ "status": "pending" }` | 200 · 400 · 404 · 500 |
| DELETE | `/api/requisitions/:id` | ลบใบเบิก (ห้ามลบใบที่จ่ายแล้ว) | 204 · 400 · 404 |
| GET | `/api/summary` | จำนวนใบเบิกแต่ละสถานะ และอะไหล่ที่ต่ำกว่าจุดสั่งซื้อ | 200 |

กฎที่มีใน v1: จำนวนเบิกต้องเป็นจำนวนเต็มตั้งแต่ 1 (ตรวจทั้งตอนสร้างและตอนแก้จำนวน) · อนุมัติต้องเลือกผู้อนุมัติ · จ่ายของต้องมีคงเหลือพอ แล้วตัดยอดคลังพร้อมเปลี่ยนสถานะ · ใบที่จ่ายแล้วลบหรือเปลี่ยนสถานะไม่ได้

## 6. ติดปัญหา

| อาการ | สาเหตุที่พบบ่อย | วิธีแก้ |
|---|---|---|
| `Cannot connect to the Docker daemon` | ยังไม่เปิด Docker Desktop | เปิดแล้วรอจนขึ้น Engine running |
| `port is already allocated` (3000 หรือ 5433) | มีโปรแกรมอื่นใช้พอร์ตนั้น | `cp .env.example .env` แล้วแก้ `APP_PORT=3001` หรือ `DB_HOST_PORT=5434` แล้ว up ใหม่ |
| เปิดเว็บได้แต่ไม่มีใบเบิก และมีข้อความโหลดไม่ได้ | db ยังไม่พร้อม หรือหยุดอยู่ | `docker compose ps` แล้วดู `docker compose logs db` |
| แก้ `server.js` แล้วไม่เห็นผล | แอปรีสตาร์ตไม่ทัน หรือโค้ดมี error | ดู `docker compose logs -f app` ถ้ามี SyntaxError ให้แก้แล้วบันทึกใหม่ |
| อยากเริ่มข้อมูลใหม่ทั้งหมด | ทดลองจนข้อมูลเลอะ | `docker compose down -v` แล้ว `docker compose up -d` |

## 7. กู้คืนเมื่อโค้ดพังจนกลับไม่ถูก

ลอง `git restore app/server.js` ก่อน ถ้ายังไม่ได้ ดึงรุ่นตั้งต้นจาก repo กลางมาทับเฉพาะ `app/` และ `db/` แล้วจดในบันทึกแล็บว่ากู้คืน

```bash
mkdir -p /tmp/pr && curl -fsSL https://github.com/se-rmutl/engse207-taskboard-bootcamp/archive/refs/tags/v1-monolith.tar.gz \
  | tar -xz -C /tmp/pr --strip-components=1
cp -R /tmp/pr/app /tmp/pr/db . && rm -rf /tmp/pr
docker compose up -d --build
```

ห้าม commit ไฟล์ `.env` และโฟลเดอร์ `node_modules` (`.gitignore` ของ repo ทีมกันไว้แล้ว)
