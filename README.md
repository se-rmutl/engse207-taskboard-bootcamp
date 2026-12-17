# ENGSE207 ระบบเบิกอะไหล่ · Bootcamp (SEC 3)

repo กลางของ **ENGSE207 สถาปัตยกรรมซอฟต์แวร์ SEC 3** (เรียนเสาร์–อาทิตย์ 6 วัน ภาค 2/2569)
**ระบบเบิกอะไหล่ของฝ่ายซ่อมบำรุง** (ระบบจำลอง ข้อมูลสมมติ) ช่างสร้างใบเบิก หัวหน้ากะอนุมัติ สโตร์จ่ายของและตัดยอดคลัง
ระบบนี้ **โตทีละสถาปัตยกรรม** เพื่อให้เห็นว่าแต่ละแบบแก้ปัญหาอะไร และสร้างปัญหาใหม่อะไร

repo นี้เก็บ **starter ของแต่ละวันเรียน หนึ่ง branch ต่อหนึ่งวัน** หน้านี้ (`main`) เป็นแผนที่ ไม่มีโค้ดระบบ
เลือก branch ของวันที่ต้องการจากตารางด้านล่าง README ของ branch นั้นบอกว่าเปลี่ยนอะไรจากวันก่อน ทำอะไรในห้อง และวิธีลองบนเครื่อง

หน้าวิชา SEC 3: https://se-rmutl.github.io/engse207-hana-2569/

## branch ของแต่ละวัน

| วัน | branch | สถาปัตยกรรม | container | ใครทำ | เปิดใช้ |
|---|---|---|---|---|---|
| วันที่ 1 | [`d1`](https://github.com/se-rmutl/engse207-taskboard-bootcamp/tree/d1) | Monolith: Express ตัวเดียวทำทุกอย่าง | app + db | ทีมลงมือเอง | ✅ |
| วันที่ 2 | [`d2`](https://github.com/se-rmutl/engse207-taskboard-bootcamp/tree/d2) | Layered + Modular Monolith | app + db | ทีมลงมือเอง | ✅ |
| วันที่ 3 | `d3` | Client–Server / N-Tier (web + api + db) | web + api + db | ทีมลงมือเอง | เช้าวันที่ 3 |
| วันที่ 4 | `d4` | N-Tier บน Cloud | web + api + db | ผู้สอนสาธิต | หลังสาธิต |
| วันที่ 5 | `d5-split` · `d5-event` | แยกบริการคลัง · Event-Driven | + inventory · + broker | ผู้สอนสาธิต | หลังสาธิต |
| วันที่ 6 | `d6` | ชุดวัดก่อน–หลังปรับหนึ่งจุด | – | ผู้สอนสาธิต | หลังสาธิต |

วันที่ 1–3 ทีมรับโค้ดเข้า repo ทีม · วันที่ 4–6 ทุกคนทายผลก่อน แล้วดูผู้สอนสาธิต ไม่ต้องรับเข้า repo ทีม (clone ไปลองเองได้)
เทียบว่าวันไหนเปลี่ยนอะไร: https://github.com/se-rmutl/engse207-taskboard-bootcamp/compare/d1...d2

## รับโค้ดเข้า repo ทีม

repo ทีม (private) สร้างจาก [engse207-hana-2569-team-template](https://github.com/se-rmutl/engse207-hana-2569-team-template) · พิมพ์ที่โฟลเดอร์ราก repo ทีม (Windows ใช้ Ubuntu/WSL 2 · macOS ใช้ Terminal)

**วันที่ 1** · ระบบ v1 ไว้ที่ราก repo ทีม (P01)

```bash
curl -fsSL https://github.com/se-rmutl/engse207-taskboard-bootcamp/archive/refs/tags/v1-monolith.tar.gz \
  | tar -xz --strip-components=1 --exclude='*/README.md' --exclude='*/.gitignore'
```

**วันที่ 2 และ 3** · คำสั่ง `take.sh` สร้างโฟลเดอร์ของรุ่นใหม่ แล้ว commit ให้ (ยังไม่ push)

```bash
B=https://raw.githubusercontent.com/se-rmutl/engse207-taskboard-bootcamp/main/tools/take.sh
curl -fsSL $B | bash -s d2                  # วันที่ 2: ย้าย v1 ที่รากเข้า v1-monolith/ แล้วสร้าง v2-layered/
curl -fsSL $B | bash -s d3                  # วันที่ 3: สร้าง v3-ntier/
curl -fsSL $B | bash -s -- --reset d2       # กู้คืน: เขียนทับ v2-layered/ ด้วย starter (ถามยืนยันก่อน)
```

- ต้อง commit งานที่ค้างก่อน คำสั่งจะหยุดถ้ามีไฟล์ที่แก้แล้วยังไม่ commit
- ไม่แตะ `README.md` `.gitignore` `docs/` `individual/` `templates/` และโฟลเดอร์รุ่นอื่น
- ห้ามคัดลอกทั้ง repo นี้ไปทับ repo ทีม

## ทดลองเองบนเครื่อง (ไม่ต้องส่ง)

repo นี้เป็น public ไม่ต้อง sign in · เปิด Docker Desktop ก่อน

```bash
git clone https://github.com/se-rmutl/engse207-taskboard-bootcamp.git
cd engse207-taskboard-bootcamp
git switch d2                    # เลือกวันที่ต้องการ
docker compose up -d --build     # วิธีรันและแผนที่โค้ดอยู่ใน RUN.md ของ branch นั้น
```

แก้หรือทำพังได้ตามสบาย ไม่ต้อง commit · เปลี่ยนวัน: `docker compose down` → `git restore .` → `git switch d3`
ถ้ารัน repo ทีมรุ่นเดียวกันอยู่ด้วย port จะชนกัน ให้ `docker compose down` อีกฝั่งก่อน

## tag

| tag | ตรงกับ |
|---|---|
| `v1-monolith` | `d1` วันแจก (ระบบตรวจ P01 เทียบไฟล์กับ tag นี้) |

ประวัติการเปลี่ยนอยู่ใน [CHANGES.md](CHANGES.md) · โครงโค้ดตั้งต้นจาก Task Board ใน [engse207-taskboard](https://github.com/se-rmutl/engse207-taskboard) ของ SEC 1–2 แล้วเปลี่ยนเรื่องเป็นงานเบิกอะไหล่ แยกกันดูแล

## สำหรับผู้สอน

- ทดสอบ branch ใหม่ทุกครั้ง: clean clone → `docker compose up -d --build` → กรณีปกติ/ผิดพลาด → restart แล้วข้อมูลยังอยู่
- ก่อนวันเรียน ดึง image ไว้ล่วงหน้า: `docker pull node:24-alpine` และ `docker pull postgres:16-alpine`
- branch สาธิตและคำตอบ (`demo/*` `ans/*`) ไม่ push ขึ้น repo นี้ · push branch ของวันถัดไปก่อนเริ่มวันนั้น
- ห้าม commit ค่าลับจริง ค่าใน `.env.example` เป็นค่าสำหรับเครื่องพัฒนาเท่านั้น

---

ENGSE207 สถาปัตยกรรมซอฟต์แวร์ · SEC 3 · ภาค 2/2569 · มทร.ล้านนา
