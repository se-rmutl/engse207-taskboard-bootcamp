// =====================================================================
// ระบบเบิกอะไหล่ · รุ่น v2 Layered (Modular Monolith)
// ---------------------------------------------------------------------
// ไฟล์นี้ "ประกอบระบบ" อย่างเดียว: ตั้งค่า Express เสิร์ฟหน้าเว็บ ผูก routes แล้วเริ่มทำงาน
// ไม่มีกฎของงาน และไม่มี SQL ของงาน
//
//   src/routes/        ชั้นรับคำขอ   อ่าน req → เรียก service → ตอบ status code
//   src/services/      ชั้นกฎของงาน  ตรวจกฎทั้งหมด ไม่รู้จัก HTTP
//   src/repositories/  ชั้นข้อมูล    คำสั่ง SQL ทั้งหมด
//
// คำขอวิ่งทางเดียว: route → service → repository → PostgreSQL
// ห้ามข้ามชั้น (route เรียก repository ตรง) และห้ามย้อนขึ้น (repository เรียก service)
// แยกโมดูลด้วยชื่อไฟล์: requisition.* part.* staff.* · โมดูลหนึ่งเรียกอีกโมดูลผ่าน service เท่านั้น
//
// ยังรันเป็น process เดียว ติดตั้งเป็นหน่วยเดียว เหมือน v1 → ยังเป็น Monolith
// =====================================================================

const express = require("express");
const path = require("path");
const db = require("./src/db");
const requisitionsRoutes = require("./src/routes/requisitions.routes");
const partsRoutes = require("./src/routes/parts.routes");
const staffRoutes = require("./src/routes/staff.routes");
const legacyRoutes = require("./src/legacy.routes");

const app = express();
const PORT = Number(process.env.PORT || 3000);

// ---------------------------------------------------------------------
// ส่วนที่ 1 · ตั้งค่าแอป และเสิร์ฟหน้าเว็บ (หน้าเว็บเหมือน v1 ต่างแค่ป้ายรุ่น)
// ---------------------------------------------------------------------
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// บันทึกทุกคำขอ API ลง log (ดูได้ด้วย docker compose logs -f app)
app.use("/api", (req, res, next) => {
  const started = Date.now();
  res.on("finish", () => {
    const ms = Date.now() - started;
    console.log(`[api] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms} ms)`);
  });
  next();
});

// ---------------------------------------------------------------------
// ส่วนที่ 2 · ตรวจสุขภาพระบบ (เป็นเรื่องของทั้งระบบ ไม่ใช่ของโมดูลใด)
// ---------------------------------------------------------------------
app.get("/api/health", async (req, res) => {
  try {
    await db.query("SELECT 1");
    res.json({ app: "ok", db: "ok", time: new Date().toISOString() });
  } catch (err) {
    res.status(503).json({ app: "ok", db: "down", error: err.message });
  }
});

// ---------------------------------------------------------------------
// ส่วนที่ 3 · ผูก routes ของแต่ละโมดูล
// ---------------------------------------------------------------------
app.use("/api", requisitionsRoutes);   // GET POST /api/requisitions
app.use("/api", partsRoutes);          // GET /api/parts
app.use("/api", staffRoutes);          // GET /api/staff
app.use(legacyRoutes);                 // ส่วนที่ยังไม่ย้าย (URL เต็ม /api/...) · ย้ายครบแล้วลบบรรทัดนี้

// ---------------------------------------------------------------------
// ส่วนที่ 4 · ตัวจัดการ error สุดท้าย
// รับเฉพาะ error ที่ไม่มี route ไหนจับ เช่น body ไม่ใช่ JSON ที่ถูกรูปแบบ
// ---------------------------------------------------------------------
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "ข้อมูลที่ส่งมาไม่ใช่ JSON ที่ถูกรูปแบบ" });
  }
  console.error(`[app] ${req.method} ${req.originalUrl} failed:`, err.message);
  res.status(500).json({ error: "เกิดข้อผิดพลาดในระบบ" });
});

// ---------------------------------------------------------------------
// ส่วนที่ 5 · เริ่มทำงาน
// ---------------------------------------------------------------------
app.listen(PORT, () => {
  console.log(`[app] Parts Requisition v2 layered listening on http://localhost:${PORT}`);
});
