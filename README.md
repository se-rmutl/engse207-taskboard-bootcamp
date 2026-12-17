# ระบบเบิกอะไหล่ · `d2` · วันที่ 2 · v2 Layered (Modular Monolith)

> branch นี้คือ **starter ของวันที่ 2** · ผู้สอนสาธิตย้ายหนึ่ง flow ในห้องแล้ว push ต่อจาก starter นี้
> ดูทุก branch และวิธีใช้ repo นี้ที่หน้าแผนที่: [branch `main`](https://github.com/se-rmutl/engse207-taskboard-bootcamp)

| | |
|---|---|
| วันเรียน | วันที่ 2 คุณภาพของระบบ และการแบ่งชั้น |
| สถาปัตยกรรม | **Layered + Modular Monolith** แยกชั้นในโค้ด แต่ยังเป็น process เดียว ติดตั้งเป็นหน่วยเดียว |
| container | `app` (Node.js + Express · ชั้น routes / services / repositories ใน `app/src/`) · `db` (PostgreSQL 16) |
| port | หน้าเว็บและ API http://localhost:3002 · ฐานข้อมูล 5442 (ไม่ชนกับ v1 ที่ 3000/5433 เปิดพร้อมกันได้) |
| ใน repo ทีม | โฟลเดอร์ `v2-layered/` (โค้ด v1 ย้ายไป `v1-monolith/` ในวันนี้) |
| ต่อจาก | [`d1`](https://github.com/se-rmutl/engse207-taskboard-bootcamp/tree/d1) |
| วันถัดไป | `d3` Client–Server / N-Tier (เปิดเช้าวันที่ 3) |

## เปลี่ยนจาก d1

พฤติกรรมของระบบเหมือนเดิม (ตรวจด้วย `tools/check/run.sh`) ที่เปลี่ยนคือ **โค้ดอยู่ที่ไหน** · กฎ "เบิกได้ครั้งละ 1–50 ชิ้น" ที่ทายไว้ในวันที่ 1 อยู่ใน starter นี้แล้ว

| ไฟล์ | เปลี่ยนอะไร |
|---|---|
| `app/server.js` | เหลือแค่ประกอบระบบ: ตั้งค่า Express · เสิร์ฟหน้าเว็บ · log · `/api/health` · ผูก routes · ตัวจัดการ error สุดท้าย |
| `app/src/routes/` | ใหม่ · ชั้นรับคำขอ อ่าน req เรียก service แล้วตอบ status code |
| `app/src/services/` | ใหม่ · ชั้นกฎของงาน · **กฎจำนวนเบิกอยู่ที่เดียว** (`checkQty`) · กฎคลังอยู่ใน `part.service` (`takeStock`) |
| `app/src/repositories/` | ใหม่ · ชั้นข้อมูล · SQL ทั้งหมด |
| `app/src/db.js` | ใหม่ · Pool ที่ใช้ร่วมกัน และ `withTransaction` สำหรับงานที่ต้องสำเร็จพร้อมกันหลายคำสั่ง |
| `app/src/errors.js` | ใหม่ · `ValidationError` (→ 400) และ `NotFoundError` (→ 404) |
| `app/src/legacy.routes.js` | route ที่ **ยังไม่ย้าย** คัดลอกจาก v1: แก้จำนวน · เปลี่ยนสถานะ · ลบใบเบิก · สรุป |
| `tools/check/run.sh` | ใหม่ · ตรวจพฤติกรรม API 25 กรณีด้วย curl ได้ PASS/FAIL |
| `.taskboard` | บอกคำสั่ง `take.sh` ว่าโค้ดของ branch นี้ไปอยู่โฟลเดอร์ `v2-layered/` |

แบ่งเป็น 3 โมดูลตามชื่อไฟล์: `requisition` (ใบเบิก) · `part` (คลังอะไหล่) · `staff` (พนักงาน)
flow ที่ย้ายแล้ว: ดูใบเบิก · สร้างใบเบิก · ดูคลัง · รายชื่อพนักงาน · ดูทีละชั้นที่ https://github.com/se-rmutl/engse207-taskboard-bootcamp/compare/d1...d2

## ในวันนี้

- **ช่วงเช้า:** ทดลองคุณภาพกับ v1 ของทีม (หยุดฐานข้อมูล · รายงานหนัก · `down -v`) แล้วจดตัวเลข
- **ผู้สอนสาธิต:** เดิน flow "สร้างใบเบิก" ทีละชั้น route → service → repository แล้วย้าย "แก้จำนวน" ออกจาก `legacy.routes.js` สด
- **ทีมทำ:** รับ v2 เข้า repo ทีม · ย้าย "ลบใบเบิก" แล้วจึงย้าย "เปลี่ยนสถานะ" (ใช้ `db.withTransaction` และ `part.service.takeStock` ที่มีให้แล้ว) · `tools/check/run.sh` ต้องผ่านเท่าเดิมทั้งก่อนและหลังย้าย · หัวหน้าฝ่ายเปลี่ยนกฎเป็นครั้งละ 1–20 ชิ้น นับว่าแก้กี่จุด เทียบกับ v1
- บันทึกแล็บ: `docs/labs/d2.md` ใน repo ทีม · สื่อของวันอยู่ที่หน้าวิชา SEC 3

## รับโค้ดเข้า repo ทีม และกู้คืน

ที่โฟลเดอร์ราก repo ทีม · commit งานที่ค้างก่อน

```bash
B=https://raw.githubusercontent.com/se-rmutl/engse207-taskboard-bootcamp/main/tools/take.sh
curl -fsSL $B | bash -s d2                  # ครั้งแรก: ย้าย v1 ที่รากเข้า v1-monolith/ แล้วสร้าง v2-layered/
curl -fsSL $B | bash -s -- --reset d2       # กู้คืน: เขียนทับ v2-layered/ ด้วย starter นี้ (ถามยืนยันก่อน)
git push
```

กู้คืนแล้วให้จดในบันทึกแล็บว่ากู้คืนจาก `d2`

## ทดลองบนเครื่อง (ไม่ต้องส่ง)

```bash
git clone https://github.com/se-rmutl/engse207-taskboard-bootcamp.git      # ถ้ายังไม่มี
cd engse207-taskboard-bootcamp
git switch d2
docker compose up -d --build     # เปิด http://localhost:3002
bash tools/check/run.sh          # ต้องได้ PASS 25/25
```

ทำพังได้ตามสบาย คืนสภาพด้วย `git restore .` · ปิดด้วย `docker compose down` · แผนที่โค้ดและวิธีย้ายอยู่ใน [RUN.md](RUN.md)

---

ENGSE207 สถาปัตยกรรมซอฟต์แวร์ · SEC 3 · ภาค 2/2569 · มทร.ล้านนา · https://se-rmutl.github.io/engse207-hana-2569/
