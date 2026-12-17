# Task Board · `d1` · วันที่ 1 · v1 Monolith

> branch นี้คือ **starter ของวันที่ 1** โค้ดตรงกับ tag `v1-monolith`
> ดูทุก branch และวิธีใช้ repo นี้ที่หน้าแผนที่: [branch `main`](https://github.com/se-rmutl/engse207-taskboard-bootcamp)

| | |
|---|---|
| วันเรียน | วันที่ 1 มองระบบเป็นสถาปัตยกรรม |
| สถาปัตยกรรม | **Monolith** · Express ตัวเดียวเสิร์ฟหน้าเว็บ รับ API ตรวจกฎของงาน และเขียน SQL อยู่ในไฟล์เดียว |
| container | `app` (Node.js + Express) · `db` (PostgreSQL 16) |
| port | หน้าเว็บและ API http://localhost:3000 · ฐานข้อมูล 5433 |
| ใน repo ทีม | ที่ราก repo (วันที่ 2 คำสั่ง `take.sh d2` ย้ายเข้า `v1-monolith/` ให้) |
| วันถัดไป | [`d2`](https://github.com/se-rmutl/engse207-taskboard-bootcamp/tree/d2) Layered |

## ในวันนี้

- **ผู้สอนสาธิต:** ตามคำขอ "สร้างงาน" จากหน้าจอถึงฐานข้อมูล ด้วย Network panel คู่กับ `docker compose logs -f app`
- **ทีมทำ:** นำโค้ดเข้า repo ทีม (P01) แล้วรัน · ทายก่อนแล้วดูผลจริง (สร้างสำเร็จ · ชื่อว่าง · ฐานข้อมูลหยุด) · ทายว่าถ้าลูกค้าเปลี่ยนกฎของชื่องาน ต้องแก้ที่ไหนบ้าง
- บันทึกแล็บ: `docs/labs/d1.md` ใน repo ทีม · สื่อของวันอยู่ที่หน้าวิชา SEC 3

## ในโฟลเดอร์มีอะไร

```
docker-compose.yml   2 container: app และ db
.env.example         ค่าตั้งต้น คัดลอกเป็น .env ถ้าต้องการแก้
app/server.js        แอปทั้งหมดอยู่ในไฟล์นี้: หน้าเว็บ + API + กฎของงาน + SQL
app/public/          index.html · app.js (event → fetch → render) · style.css
db/init/             01-schema.sql (members projects tasks) · 02-seed.sql (สมาชิก 4 คน งาน 7 งาน)
RUN.md               วิธีรัน คำสั่งที่ใช้บ่อย และแผนที่โค้ด
```

## นำเข้า repo ทีม (P01 · ทำครั้งเดียวในวันที่ 1)

ที่โฟลเดอร์ราก repo ทีม (Windows ใช้ Ubuntu/WSL 2 · macOS ใช้ Terminal)

```bash
curl -fsSL https://github.com/se-rmutl/engse207-taskboard-bootcamp/archive/refs/tags/v1-monolith.tar.gz \
  | tar -xz --strip-components=1 --exclude='*/README.md' --exclude='*/.gitignore'
git status        # ต้องเห็น app/ db/ docker-compose.yml .env.example RUN.md เป็นไฟล์ใหม่
docker compose up -d --build
```

เปิด http://localhost:3000 ต้องเห็นบอร์ด 3 คอลัมน์และงานตัวอย่าง 7 งาน แล้ว **commit ก่อนแก้โค้ดใด ๆ** (ระบบตรวจว่าไฟล์ตรงกับต้นฉบับ v1)
คำสั่งนี้ไม่แตะ `README.md` `.gitignore` `docs/` `individual/` และ `templates/` ของทีม

ถ้าโค้ดพังระหว่างวัน คืนสภาพด้วย `git restore .` (ทิ้งสิ่งที่แก้ที่ยังไม่ commit)

## ทดลองบนเครื่อง (ไม่ต้องส่ง)

```bash
git clone https://github.com/se-rmutl/engse207-taskboard-bootcamp.git
cd engse207-taskboard-bootcamp
git switch d1
docker compose up -d --build
```

---

ENGSE207 สถาปัตยกรรมซอฟต์แวร์ · SEC 3 · ภาค 2/2569 · มทร.ล้านนา · https://se-rmutl.github.io/engse207-hana-2569/
