-- ระบบเบิกอะไหล่ · ข้อมูลตั้งต้น (ข้อมูลสมมติทั้งหมด ไม่ใช่ข้อมูลของบริษัทใด)
-- ฝ่ายซ่อมบำรุงของโรงงานประกอบแผงวงจร 4 ไลน์ผลิต

INSERT INTO staff (name, role) VALUES
  ('สมชาย', 'technician'),
  ('วิไลพร', 'technician'),
  ('ประเสริฐ', 'leader'),
  ('อรุณี', 'leader'),
  ('กิตติ', 'store');

INSERT INTO parts (code, name, unit, stock, reorder_point) VALUES
  ('NZL-503', 'หัวดูดเครื่อง SMT เบอร์ 503', 'ชิ้น', 18, 10),
  ('FDR-8MM', 'ฟีดเดอร์เทป 8 มม.', 'ตัว', 4, 3),
  ('BLT-C42', 'สายพานคอนเวเยอร์ 42 ซม.', 'เส้น', 2, 3),
  ('SNS-PR12', 'เซนเซอร์ตรวจบอร์ด PR12', 'ตัว', 6, 4),
  ('TIP-900', 'ปลายหัวแร้ง 900M', 'ชิ้น', 35, 15),
  ('FUS-5A', 'ฟิวส์ 5A', 'ชิ้น', 60, 20);

INSERT INTO requisitions (part_id, qty, line, requester_id, status, approver_id) VALUES
  (6, 5, 'ไลน์ A · เครื่อง SMT', 1, 'issued', 3),
  (4, 2, 'ไลน์ D · เครื่องตรวจ AOI', 1, 'issued', 4),
  (5, 10, 'ไลน์ B · เครื่อง SMT', 2, 'approved', 3),
  (1, 4, 'ไลน์ A · เครื่อง SMT', 1, 'pending', NULL),
  (3, 1, 'ไลน์ C · เตาอบรีโฟลว์', 2, 'pending', NULL);
