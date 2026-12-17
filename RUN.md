# ระบบเบิกอะไหล่ · วิธีรันและแผนที่โค้ด (รุ่น v2 Layered)

ไฟล์นี้มากับโค้ดระบบเบิกอะไหล่รุ่น v2 ใช้ตั้งแต่วันที่ 2 ของ ENGSE207 SEC 3 · ใน repo ทีมอยู่ที่ `v2-layered/RUN.md` · ข้อมูลในระบบเป็นข้อมูลสมมติทั้งหมด

## 1. ในโฟลเดอร์มีอะไร

```
docker-compose.yml        สั่งรัน 2 container: app และ db (เหมือน v1 แต่ port 3002/5442)
.env.example              ค่าตั้งต้น คัดลอกเป็น .env ถ้าต้องการแก้ (ไฟล์ .env ไม่ขึ้น Git)
app/
  server.js               ประกอบระบบอย่างเดียว: Express · หน้าเว็บ · log · health · ผูก routes
  src/
    db.js                 Pool เชื่อม PostgreSQL · withTransaction (ใช้ได้เฉพาะชั้น repositories และ services)
    errors.js             ValidationError (→ 400) · NotFoundError (→ 404)
    routes/               ชั้นรับคำขอ      requisitions.routes.js  parts.routes.js  staff.routes.js
    services/             ชั้นกฎของงาน     requisition.service.js  part.service.js  staff.service.js
    repositories/         ชั้นข้อมูล (SQL)  requisition.repository.js part.repository.js staff.repository.js
    legacy.routes.js      route ที่ยังไม่ย้าย คัดลอกจาก v1 (แก้จำนวน · เปลี่ยนสถานะ · ลบ · สรุป)
  public/                 หน้าเว็บ เหมือน v1 (ต่างแค่ป้ายรุ่น)
  Dockerfile · package.json
db/init/                  ตาราง staff parts requisitions + ข้อมูลสมมติ (เหมือน v1)
tools/check/run.sh        ตรวจพฤติกรรม API 25 กรณี
```

## 2. รันครั้งแรก

เปิด Docker Desktop ก่อน (Windows ใช้เทอร์มินัล Ubuntu/WSL 2 · macOS ใช้ Terminal) แล้วอยู่ที่โฟลเดอร์นี้ (ใน repo ทีมคือ `v2-layered/`)

```bash
docker compose up -d --build     # ครั้งแรก 1–3 นาที
docker compose ps                # app: Up · db: Up (healthy)
bash tools/check/run.sh          # ต้องได้ PASS 25/25
```

เปิด http://localhost:3002 ต้องเห็นบอร์ดใบเบิกเหมือน v1 ป้ายมุมขวาบนเขียนว่า v2 Layered
ถ้า v1 (`v1-monolith/`) เปิดอยู่ด้วย ใช้ได้พร้อมกัน v1 อยู่ที่ http://localhost:3000

## 3. คำสั่งที่ใช้บ่อย

| คำสั่ง | ใช้เมื่อ |
|---|---|
| `docker compose up -d` | เปิดระบบ |
| `docker compose logs -f app` | ดู log ของแอปแบบสด (Ctrl+C เพื่อออก) |
| `docker compose down` | ปิดระบบ ข้อมูลยังอยู่ใน volume |
| `docker compose down -v` | ปิดและ **ล้างข้อมูลทั้งหมด** กลับเป็นข้อมูลตั้งต้นเมื่อ up ครั้งถัดไป |
| `docker compose up -d --build` | สร้าง image ใหม่ เมื่อแก้ `package.json` หรือ `Dockerfile` |
| `docker compose exec db psql -U partsreq -d partsreq` | เข้าไปดูข้อมูล พิมพ์ `\q` เพื่อออก |
| `bash tools/check/run.sh` | ตรวจว่าพฤติกรรมยังเหมือนเดิม |

แก้ไฟล์ใน `app/server.js` หรือ `app/src/` แล้วแอปรีสตาร์ตเอง ดูใน log ว่ามี error หรือไม่

## 4. แผนที่โค้ด: คำขอ "สร้างใบเบิก" วิ่งผ่านตรงไหน

```
เบราว์เซอร์                  ชั้นรับคำขอ                         ชั้นกฎของงาน                       ชั้นข้อมูล                               PostgreSQL
public/app.js               routes/requisitions.routes.js      services/requisition.service.js   repositories/requisition.repository.js
api.createRequisition() ──► router.post("/requisitions")  ──► createRequisition(input)     ──► insert(requisition)             ──► INSERT INTO requisitions
  POST /api/requisitions      requisitionService.create...       checkQty(): จำนวนเต็ม 1–50          SQL อย่างเดียว
                              แปลง error เป็น status              ไลน์ อะไหล่ ผู้เบิก ครบไหม
                                                                 → ValidationError
แสดงใบเบิกใหม่       ◄──── 201 + JSON                  ◄──── ใบเบิกที่สร้าง               ◄──── result.rows[0]
error ใต้ฟอร์ม       ◄──── 400 {"error": ...}          ◄──── throw ValidationError
                     ◄──── 500 "เกิดข้อผิดพลาดในระบบ" (error อื่น เช่น db หยุด)
```

กติกาของชั้น

| ชั้น | รู้จัก | ห้าม |
|---|---|---|
| routes | `req` `res` status code · เรียก service | มีกฎของงาน · มี SQL · เรียก repository ตรง |
| services | กฎของงาน · เรียก repository ของโมดูลตัวเอง · เรียก service ของโมดูลอื่น · `db.withTransaction` | รู้จัก `req` `res` · ตอบ status code · มี SQL |
| repositories | SQL · `db` · `tx` ที่ service ส่งมา | มีกฎของงาน · เรียก service |

โมดูลแยกด้วยชื่อไฟล์ (`requisition.*` `part.*` `staff.*`) · ถ้า requisition ต้องตัดยอดคลัง ให้เรียก `part.service` ไม่ใช่ `part.repository` และไม่เขียน SQL ของตาราง `parts` เอง

## 5. งานที่ต้องสำเร็จพร้อมกัน: จ่ายของ

การจ่ายของแก้ 2 ตาราง คือ ตัดยอด `parts` และเปลี่ยนสถานะ `requisitions` ถ้าสำเร็จแค่ครึ่งเดียว ข้อมูลคลังจะผิด
v1 จึงเขียน `BEGIN` `COMMIT` `ROLLBACK` เองใน route (ดู `legacy.routes.js` ส่วน 5.4) · v2 รวมไว้ที่ `db.withTransaction`

```js
// ในชั้น services · ทุกคำสั่งที่ส่ง tx ไป อยู่ในรายการเดียวกัน
return db.withTransaction(async (tx) => {
  const current = await requisitionRepository.findByIdForUpdate(id, tx);
  ...
  await partService.takeStock(current.part_id, current.qty, tx);   // กฎ "คงเหลือต้องพอ" อยู่ในโมดูล part
  return requisitionRepository.updateStatus(id, status, approverId, tx);
});
```

งานจบปกติ ระบบ `COMMIT` ให้ · โยน error ใด ๆ ออกมา (รวม `ValidationError`) ระบบ `ROLLBACK` ให้ แล้ว route แปลงเป็น 400/404/500 ตามเดิม

## 6. API ทั้งหมด และอยู่ที่ไหนตอนนี้

| Method | URL | ทำอะไร | ผลที่ตอบ | อยู่ที่ |
|---|---|---|---|---|
| GET | `/api/health` | ตรวจว่าแอปและฐานข้อมูลพร้อม | 200 · 503 | `server.js` |
| GET | `/api/staff` | รายชื่อพนักงาน | 200 | `staff.routes.js` |
| GET | `/api/parts` | อะไหล่และยอดคงเหลือ | 200 | `parts.routes.js` |
| GET | `/api/requisitions` | ใบเบิกทั้งหมด พร้อมชื่ออะไหล่ ผู้เบิก ผู้อนุมัติ | 200 | `requisitions.routes.js` |
| POST | `/api/requisitions` | สร้างใบเบิก `{ "partId": 1, "qty": 2, "line": "ไลน์ A", "requesterId": 1 }` | 201 · 400 | `requisitions.routes.js` |
| PATCH | `/api/requisitions/:id` | แก้จำนวน `{ "qty": 3 }` (เฉพาะใบที่รออนุมัติ) | 200 · 400 · 404 | `legacy.routes.js` (ผู้สอนย้ายในห้อง) |
| PATCH | `/api/requisitions/:id/status` | เปลี่ยนสถานะ `{ "status": "approved", "approverId": 3 }` · `{ "status": "issued" }` · `{ "status": "pending" }` | 200 · 400 · 404 · 500 | `legacy.routes.js` (รอย้าย) |
| DELETE | `/api/requisitions/:id` | ลบใบเบิก (ห้ามลบใบที่จ่ายแล้ว) | 204 · 400 · 404 | `legacy.routes.js` (รอย้าย) |
| GET | `/api/summary` | จำนวนใบเบิกแต่ละสถานะ และอะไหล่ที่ต่ำกว่าจุดสั่งซื้อ | 200 | `legacy.routes.js` (รอย้าย ไม่บังคับ) |

## 7. ย้าย route ออกจาก legacy.routes.js

ทำทีละ route และรันตรวจทุกครั้ง · แนะนำให้ย้าย "ลบใบเบิก" ก่อน เพราะสั้นที่สุด แล้วจึงย้าย "เปลี่ยนสถานะ"

1. รัน `bash tools/check/run.sh` ก่อนเริ่ม จดผล (ต้องได้ 25/25)
2. SQL ของ route นั้น → ฟังก์ชันใหม่ใน `repositories/requisition.repository.js` คืนข้อมูล ไม่ตอบ HTTP
3. กฎของงาน → ฟังก์ชันใหม่ใน `services/requisition.service.js` ผิดกฎโยน `ValidationError` ไม่พบโยน `NotFoundError`
4. รับคำขอ → route ใหม่ใน `routes/requisitions.routes.js` แปลง error เป็น 400 / 404 / 500 แบบเดียวกับ `router.post("/requisitions")`
5. ลบ route นั้นออกจาก `legacy.routes.js`
6. รัน `bash tools/check/run.sh` อีกครั้ง ต้องได้ผลเท่าเดิม แล้วจึง commit

ย้ายครบแล้วลบไฟล์ `legacy.routes.js` บรรทัด `app.use(legacyRoutes)` ใน `server.js` และฟังก์ชัน `connect` ใน `db.js`

## 8. tools/check/run.sh

ตรวจพฤติกรรมของ API ผ่าน HTTP 25 กรณี (อ่านข้อมูล 4 · สร้าง 6 · แก้จำนวน 3 · สถานะ 8 · ลบ 3 · สรุป 1) สร้างใบเบิกทดสอบเอง (ไลน์ `CHECK`) แล้วลบทิ้งตอนจบ
ยกเว้นใบที่จ่ายของแล้ว 1 ใบ ซึ่งลบไม่ได้ตามกฎ จึงเหลือในคอลัมน์จ่ายแล้ว และคลังของอะไหล่ที่จ่ายลด 1 ทุกครั้งที่รัน (ล้างด้วย `docker compose down -v` แล้ว up)

```bash
bash tools/check/run.sh                                  # ระบบในโฟลเดอร์นี้ (port จาก .env หรือ .env.example)
BASE=http://localhost:3000 bash tools/check/run.sh       # ระบบที่ port อื่น เช่น v1 (v1 ไม่มีขอบบน 50 กรณี 09 และ 12 จึงไม่ผ่าน)
QTY_MAX=20 bash tools/check/run.sh                       # เมื่อหัวหน้าฝ่ายเปลี่ยนกฎเป็นครั้งละ 1–20
```

ได้ `FAIL` ให้ดูบรรทัดนั้นว่าได้ status อะไร แล้วไล่ต่อใน `docker compose logs -f app`

## 9. ติดปัญหา

| อาการ | สาเหตุที่พบบ่อย | วิธีแก้ |
|---|---|---|
| `port is already allocated` (3002 หรือ 5442) | มีโปรแกรมอื่นหรือรุ่นเดียวกันอีกชุดใช้พอร์ตนั้น | `docker compose down` อีกฝั่ง หรือ `cp .env.example .env` แล้วแก้ `APP_PORT` `DB_HOST_PORT` |
| `Cannot find module './src/...'` ใน log | ชื่อไฟล์หรือ path ใน `require` ไม่ตรง | เทียบชื่อไฟล์กับข้อ 1 · path ใน `require` นับจากไฟล์ที่เขียน |
| `requisitionService.xxx is not a function` | ลืมใส่ฟังก์ชันใน `module.exports` | เพิ่มชื่อฟังก์ชันใน `module.exports = { ... }` ท้ายไฟล์ |
| `Cannot read properties of undefined (reading 'query')` | repository ใช้ `tx.query` แต่ service ไม่ได้ส่ง `tx` มา | ส่ง `tx` เป็นพารามิเตอร์สุดท้ายทุกครั้งที่เรียกภายใน `withTransaction` |
| ได้ 404 แบบหน้า HTML แทน JSON | route ยังไม่ถูกผูก หรือ URL ใน router ซ้ำ `/api` | `requisitions.routes.js` ใช้ `"/requisitions..."` (ผูกที่ `/api` แล้ว) · `legacy.routes.js` ใช้ URL เต็ม |
| ได้ 500 ทั้งที่ควรเป็น 400/404 | route ไม่ได้แปลง error หรือ service โยน `Error` ธรรมดา | ใช้ `ValidationError` / `NotFoundError` และเช็ก `instanceof` ใน route |
| จ่ายของแล้วสถานะเปลี่ยน แต่คลังไม่ลด (หรือกลับกัน) | คำสั่งหนึ่งไม่ได้อยู่ใน transaction เดียวกัน | ทุกคำสั่งในงานนั้นต้องใช้ `tx` ตัวเดียวกัน ไม่ใช่ `db.query` |
| แก้ไฟล์แล้วไม่เห็นผล | โค้ดมี error แอปจึงไม่ขึ้น | ดู `docker compose logs -f app` |

## 10. กู้คืนเมื่อโค้ดพังจนกลับไม่ถูก

ลอง `git restore <ไฟล์>` ก่อน ถ้ายังไม่ได้ ที่โฟลเดอร์ราก repo ทีม

```bash
curl -fsSL https://raw.githubusercontent.com/se-rmutl/engse207-taskboard-bootcamp/main/tools/take.sh | bash -s -- --reset d2
```

คำสั่งนี้เขียนทับเฉพาะ `v2-layered/` ด้วย starter ของวันที่ 2 (ถามยืนยันก่อน) แล้วจดในบันทึกแล็บว่ากู้คืน

ห้าม commit ไฟล์ `.env` และโฟลเดอร์ `node_modules` (`.gitignore` ของ repo ทีมกันไว้แล้ว)
