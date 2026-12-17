-- ระบบเบิกอะไหล่ · โครงสร้างฐานข้อมูล
-- ไฟล์ในโฟลเดอร์ db/init รันครั้งเดียวตอนสร้าง volume ใหม่
-- (docker compose down -v แล้ว up อีกครั้ง จะล้างข้อมูลและรันไฟล์นี้ใหม่)

-- พนักงาน: ช่าง (เบิก) · หัวหน้ากะ (อนุมัติ) · สโตร์ (จ่ายของ)
CREATE TABLE staff (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  role        TEXT NOT NULL CHECK (role IN ('technician', 'leader', 'store')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- อะไหล่ในคลัง
CREATE TABLE parts (
  id             SERIAL PRIMARY KEY,
  code           TEXT NOT NULL UNIQUE,
  name           TEXT NOT NULL,
  unit           TEXT NOT NULL,
  stock          INTEGER NOT NULL CHECK (stock >= 0),
  reorder_point  INTEGER NOT NULL DEFAULT 0
);

-- ใบเบิก: รออนุมัติ (pending) → อนุมัติแล้ว (approved) → จ่ายแล้ว (issued)
CREATE TABLE requisitions (
  id            SERIAL PRIMARY KEY,
  part_id       INTEGER NOT NULL REFERENCES parts(id),
  qty           INTEGER NOT NULL,
  line          TEXT NOT NULL,
  requester_id  INTEGER NOT NULL REFERENCES staff(id),
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'issued')),
  approver_id   INTEGER REFERENCES staff(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
