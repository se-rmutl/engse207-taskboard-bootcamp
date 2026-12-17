# ประวัติการเปลี่ยนแปลง

## 17 ธ.ค. 2569 (เย็น) · `d2` เป็นระบบเบิกอะไหล่ v2 Layered

- `d2` ทำใหม่จาก `d1` (แทน Task Board v2): `app/server.js` เหลือแค่ประกอบระบบ · 3 โมดูล `requisition` `part` `staff` แต่ละโมดูลมี routes / services / repositories
- flow ที่ย้ายแล้ว: ดูใบเบิก · สร้างใบเบิก · ดูคลัง · รายชื่อพนักงาน · กฎจำนวนเบิก 1–50 อยู่ที่เดียว (`checkQty`)
- `db.withTransaction` แทน BEGIN/COMMIT/ROLLBACK ที่เขียนเอง · `part.service.takeStock` (กฎคงเหลือต้องพอ) มีให้แล้ว ใช้ตอนทีมย้ายเปลี่ยนสถานะ
- `legacy.routes.js` เหลือ แก้จำนวน (ผู้สอนย้ายในห้อง) · เปลี่ยนสถานะ · ลบใบเบิก (ทีมย้าย) · สรุป
- `tools/check/run.sh` 25 กรณี · ใบที่จ่ายแล้ว 1 ใบต่อการรันลบไม่ได้ตามกฎ จึงเหลือในระบบ · `QTY_MAX=20` ใช้ตอนหัวหน้าฝ่ายเปลี่ยนกฎ
- ทดสอบ: starter · ฉบับผู้สอนย้ายแก้จำนวน · ฉบับย้ายครบ ได้ 25/25 ทุกฉบับ · ฐานข้อมูลหยุดได้ 503/500 แล้วกลับมาเอง · transaction ย้อนคลังเมื่อพังกลางทาง · `take.sh d2` บน repo ทีมจำลอง

## 17 ธ.ค. 2569 (บ่าย) · เปลี่ยนเรื่องเป็นระบบเบิกอะไหล่

- `d1` เป็นระบบเบิกอะไหล่ v1 Monolith โครงไฟล์เดียวกับ Task Board v1: ตาราง staff parts requisitions · สถานะ pending → approved → issued · กฎ จำนวนเต็มตั้งแต่ 1 (สองที่) อนุมัติต้องมีผู้อนุมัติ จ่ายของตัดยอดคลังใน transaction เดียว ใบที่จ่ายแล้วลบไม่ได้ · `REPORT_COST_MS` ที่ `/api/summary`
- tag `v1-monolith` จะติดที่ `d1` ฉบับนี้ (ไม่ใช่ commit ของ Task Board)
- `d2` ยังเป็น Task Board v2 รอทำใหม่เป็นระบบเบิกอะไหล่ก่อนวันที่ 2 (ทำแล้ว ดูด้านบน)

## 17 ธ.ค. 2569 · เริ่ม repo กลางของ SEC 3

- ตั้งต้นจาก [engse207-taskboard](https://github.com/se-rmutl/engse207-taskboard) ของ SEC 1–2 (ประวัติ commit เดิมยังอยู่) แล้วแยกดูแล
- หนึ่ง branch ต่อหนึ่งวันเรียน: `d1` (v1 Monolith · โค้ดเดียวกับ `t02`) · `d2` (v2 Layered · ตั้งต้นจาก starter `t04` ฉบับ 17 ธ.ค.)
- `tools/take.sh` ของ SEC 3: `d2` → `v2-layered/` (ครั้งแรกย้าย v1 ที่รากเข้า `v1-monolith/`) · `d3` → `v3-ntier/` · `--reset`
- tag `v1-monolith` ชี้ commit เดียวกับของ SEC 1–2 (ระบบตรวจ P01 เทียบไฟล์ได้ทั้งสอง repo)
