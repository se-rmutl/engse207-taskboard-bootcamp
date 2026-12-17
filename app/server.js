// =====================================================================
// ระบบเบิกอะไหล่ · รุ่น v1 Monolith
// ---------------------------------------------------------------------
// แอปนี้ตั้งใจเขียนแบบ "ทุกอย่างอยู่ในที่เดียว" เพื่อใช้เป็นจุดเริ่มต้นของรายวิชา
//   - เสิร์ฟหน้าเว็บ (ไฟล์ในโฟลเดอร์ public/)
//   - รับคำขอ HTTP ของ API
//   - ตรวจกฎของงานเบิกอะไหล่ (business rules)
//   - เขียนคำสั่ง SQL คุยกับ PostgreSQL
// ทั้งหมดรันเป็น process เดียว ติดตั้งเป็นหน่วยเดียว นี่คือ Monolith
// ในวันที่ 2 เราจะแยกไฟล์นี้เป็นชั้น (routes / services / repositories)
// =====================================================================

const express = require("express");
const path = require("path");
const { Pool } = require("pg");

const app = express();
const PORT = Number(process.env.PORT || 3000);

// ---------------------------------------------------------------------
// ส่วนที่ 1 · การเชื่อมต่อฐานข้อมูล
// ค่าทั้งหมดมาจาก environment ที่ docker-compose.yml ส่งเข้ามา
// ---------------------------------------------------------------------
const db = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || "partsreq",
  password: process.env.DB_PASSWORD || "partsreq_dev",
  database: process.env.DB_NAME || "partsreq",
  max: 10,
  connectionTimeoutMillis: 3000,
});

// ฐานข้อมูลหลุดระหว่างทาง ไม่ให้ทั้งแอปล้ม ให้คำขอถัดไปเชื่อมใหม่เอง
db.on("error", (err) => console.error("[db] connection error:", err.message));

// ---------------------------------------------------------------------
// ส่วนที่ 2 · ตั้งค่าแอป และเสิร์ฟหน้าเว็บ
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
// ส่วนที่ 3 · API ตรวจสุขภาพระบบ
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
// ส่วนที่ 4 · API พนักงาน และอะไหล่ในคลัง
// ---------------------------------------------------------------------
app.get("/api/staff", async (req, res) => {
  try {
    const result = await db.query("SELECT id, name, role FROM staff ORDER BY id");
    res.json(result.rows);
  } catch (err) {
    console.error("[api] GET /api/staff failed:", err.message);
    res.status(500).json({ error: "เกิดข้อผิดพลาดในระบบ" });
  }
});

app.get("/api/parts", async (req, res) => {
  try {
    const result = await db.query(
      "SELECT id, code, name, unit, stock, reorder_point FROM parts ORDER BY id"
    );
    res.json(result.rows);
  } catch (err) {
    console.error("[api] GET /api/parts failed:", err.message);
    res.status(500).json({ error: "เกิดข้อผิดพลาดในระบบ" });
  }
});

// ---------------------------------------------------------------------
// ส่วนที่ 5 · API ใบเบิก (requisitions)
// ---------------------------------------------------------------------

// 5.1 ดูใบเบิกทั้งหมด พร้อมชื่ออะไหล่ ผู้เบิก และผู้อนุมัติ
app.get("/api/requisitions", async (req, res) => {
  try {
    const result = await db.query(
      `SELECT r.id, r.part_id, p.name AS part_name, p.unit, r.qty, r.line,
              r.requester_id, s1.name AS requester_name,
              r.status, r.approver_id, s2.name AS approver_name, r.created_at
         FROM requisitions r
         JOIN parts p ON p.id = r.part_id
         JOIN staff s1 ON s1.id = r.requester_id
         LEFT JOIN staff s2 ON s2.id = r.approver_id
        ORDER BY r.id`
    );
    res.json(result.rows);
  } catch (err) {
    console.error("[api] GET /api/requisitions failed:", err.message);
    res.status(500).json({ error: "เกิดข้อผิดพลาดในระบบ" });
  }
});

// 5.2 สร้างใบเบิกใหม่
app.post("/api/requisitions", async (req, res) => {
  try {
    // กฎ: จำนวนเบิกต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป
    const qty = Number(req.body.qty);
    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({ error: "กรุณาใส่จำนวนเบิกเป็นจำนวนเต็มตั้งแต่ 1" });
    }
    const partId = Number(req.body.partId);
    const requesterId = Number(req.body.requesterId);
    const line = (req.body.line || "").trim();
    if (!partId || !requesterId || line === "") {
      return res.status(400).json({ error: "กรุณาเลือกอะไหล่ ไลน์ และผู้เบิกให้ครบ" });
    }

    const result = await db.query(
      `INSERT INTO requisitions (part_id, qty, line, requester_id, status)
       VALUES ($1, $2, $3, $4, 'pending')
       RETURNING id, part_id, qty, line, requester_id, status, created_at`,
      [partId, qty, line, requesterId]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("[api] POST /api/requisitions failed:", err.message);
    res.status(500).json({ error: "เกิดข้อผิดพลาดในระบบ" });
  }
});

// 5.3 แก้จำนวนเบิก (เฉพาะใบที่ยังรออนุมัติ)
app.patch("/api/requisitions/:id", async (req, res) => {
  try {
    // กฎ: จำนวนเบิกต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป (กฎเดียวกับตอนสร้าง แต่เขียนซ้ำไว้อีกที่)
    const qty = Number(req.body.qty);
    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({ error: "กรุณาใส่จำนวนเบิกเป็นจำนวนเต็มตั้งแต่ 1" });
    }

    const current = await db.query("SELECT status FROM requisitions WHERE id = $1", [req.params.id]);
    if (current.rowCount === 0) {
      return res.status(404).json({ error: "ไม่พบใบเบิกนี้" });
    }
    if (current.rows[0].status !== "pending") {
      return res.status(400).json({ error: "แก้จำนวนได้เฉพาะใบเบิกที่รออนุมัติ" });
    }

    const result = await db.query(
      `UPDATE requisitions SET qty = $1, updated_at = now()
        WHERE id = $2
        RETURNING id, part_id, qty, line, requester_id, status`,
      [qty, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error("[api] PATCH /api/requisitions/:id failed:", err.message);
    res.status(500).json({ error: "เกิดข้อผิดพลาดในระบบ" });
  }
});

// 5.4 เปลี่ยนสถานะใบเบิก pending → approved → issued (และย้อน approved → pending ได้)
app.patch("/api/requisitions/:id/status", async (req, res) => {
  const client = await db.connect().catch((err) => {
    console.error("[api] PATCH /api/requisitions/:id/status failed:", err.message);
    res.status(500).json({ error: "เกิดข้อผิดพลาดในระบบ" });
    return null;
  });
  if (!client) return;

  try {
    const status = req.body.status;
    // ยังไม่ได้ตรวจว่า status เป็นค่าที่ระบบรู้จักหรือไม่
    // ฐานข้อมูลจะปฏิเสธเองด้วย CHECK constraint (ลองส่ง "flying" ดูว่าได้ status อะไร)

    await client.query("BEGIN");
    const current = await client.query(
      "SELECT status, part_id, qty FROM requisitions WHERE id = $1 FOR UPDATE",
      [req.params.id]
    );
    if (current.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "ไม่พบใบเบิกนี้" });
    }
    const r = current.rows[0];
    let approverId = null;

    // กฎ: ใบเบิกที่จ่ายของแล้ว เปลี่ยนสถานะไม่ได้ (ของออกจากคลังไปแล้ว)
    if (r.status === "issued") {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "ใบเบิกที่จ่ายแล้วเปลี่ยนสถานะไม่ได้" });
    }

    // กฎ: อนุมัติต้องระบุผู้อนุมัติ
    if (status === "approved") {
      approverId = req.body.approverId ? Number(req.body.approverId) : null;
      if (approverId === null) {
        await client.query("ROLLBACK");
        return res.status(400).json({ error: "ต้องเลือกผู้อนุมัติก่อนอนุมัติ" });
      }
    }

    // กฎ: จ่ายของได้เฉพาะใบที่อนุมัติแล้ว และคงเหลือต้องพอ แล้วตัดยอดคลังในรายการเดียวกัน
    if (status === "issued") {
      if (r.status !== "approved") {
        await client.query("ROLLBACK");
        return res.status(400).json({ error: "จ่ายของได้เฉพาะใบเบิกที่อนุมัติแล้ว" });
      }
      const part = await client.query("SELECT stock, name FROM parts WHERE id = $1 FOR UPDATE", [r.part_id]);
      if (part.rows[0].stock < r.qty) {
        await client.query("ROLLBACK");
        return res.status(400).json({ error: `คงเหลือไม่พอ (${part.rows[0].name} เหลือ ${part.rows[0].stock})` });
      }
      await client.query("UPDATE parts SET stock = stock - $1 WHERE id = $2", [r.qty, r.part_id]);
    }

    const result = await client.query(
      `UPDATE requisitions
          SET status = $1,
              approver_id = CASE WHEN $1 = 'pending' THEN NULL WHEN $1 = 'approved' THEN $2 ELSE approver_id END,
              updated_at = now()
        WHERE id = $3
        RETURNING id, part_id, qty, line, requester_id, status, approver_id`,
      [status, approverId, req.params.id]
    );
    await client.query("COMMIT");
    res.json(result.rows[0]);
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("[api] PATCH /api/requisitions/:id/status failed:", err.message);
    res.status(500).json({ error: "เกิดข้อผิดพลาดในระบบ" });
  } finally {
    client.release();
  }
});

// 5.5 ลบใบเบิก
app.delete("/api/requisitions/:id", async (req, res) => {
  try {
    const current = await db.query("SELECT status FROM requisitions WHERE id = $1", [req.params.id]);
    if (current.rowCount === 0) {
      return res.status(404).json({ error: "ไม่พบใบเบิกนี้" });
    }
    // กฎ: ใบเบิกที่จ่ายของแล้วลบไม่ได้ (ของออกจากคลังไปแล้ว)
    if (current.rows[0].status === "issued") {
      return res.status(400).json({ error: "ใบเบิกที่จ่ายแล้วลบไม่ได้" });
    }
    await db.query("DELETE FROM requisitions WHERE id = $1", [req.params.id]);
    res.status(204).end();
  } catch (err) {
    console.error("[api] DELETE /api/requisitions/:id failed:", err.message);
    res.status(500).json({ error: "เกิดข้อผิดพลาดในระบบ" });
  }
});

// ---------------------------------------------------------------------
// ส่วนที่ 6 · รายงานสรุปการเบิก
// REPORT_COST_MS จำลองงานคำนวณหนักที่ใช้ CPU ของ process เดียวกับทุกคำขอ
// (ค่าเริ่มต้น 0 · ใช้ในการทดลองคุณภาพ เพื่อดูว่างานหนักงานเดียวกระทบผู้ใช้คนอื่นอย่างไร)
// ---------------------------------------------------------------------
const REPORT_COST_MS = Number(process.env.REPORT_COST_MS || 0);

function simulateHeavyWork(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    // วนรอบเปล่า ๆ ระหว่างนี้ process ตอบคำขออื่นไม่ได้
  }
}

app.get("/api/summary", async (req, res) => {
  try {
    const byStatus = await db.query(
      "SELECT status, COUNT(*)::int AS count FROM requisitions GROUP BY status"
    );
    const lowStock = await db.query(
      "SELECT name, stock, reorder_point FROM parts WHERE stock < reorder_point ORDER BY id"
    );
    if (REPORT_COST_MS > 0) simulateHeavyWork(REPORT_COST_MS);

    const counts = { pending: 0, approved: 0, issued: 0 };
    byStatus.rows.forEach((r) => { counts[r.status] = r.count; });
    res.json({ counts, low_stock: lowStock.rows });
  } catch (err) {
    console.error("[api] GET /api/summary failed:", err.message);
    res.status(500).json({ error: "เกิดข้อผิดพลาดในระบบ" });
  }
});

// ---------------------------------------------------------------------
// ส่วนที่ 7 · เริ่มทำงาน
// ---------------------------------------------------------------------
app.listen(PORT, () => {
  console.log(`[app] Parts Requisition v1 monolith listening on http://localhost:${PORT}`);
});
