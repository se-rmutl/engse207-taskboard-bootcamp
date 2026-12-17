# ประวัติการเปลี่ยนแปลง

## 17 ธ.ค. 2569 · เริ่ม repo กลางของ SEC 3

- ตั้งต้นจาก [engse207-taskboard](https://github.com/se-rmutl/engse207-taskboard) ของ SEC 1–2 (ประวัติ commit เดิมยังอยู่) แล้วแยกดูแล
- หนึ่ง branch ต่อหนึ่งวันเรียน: `d1` (v1 Monolith · โค้ดเดียวกับ `t02`) · `d2` (v2 Layered · ตั้งต้นจาก starter `t04` ฉบับ 17 ธ.ค.)
- `tools/take.sh` ของ SEC 3: `d2` → `v2-layered/` (ครั้งแรกย้าย v1 ที่รากเข้า `v1-monolith/`) · `d3` → `v3-ntier/` · `--reset`
- tag `v1-monolith` ชี้ commit เดียวกับของ SEC 1–2 (ระบบตรวจ P01 เทียบไฟล์ได้ทั้งสอง repo)
