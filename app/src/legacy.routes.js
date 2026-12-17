// =====================================================================
// ส่วนที่ยังไม่ย้าย · รอย้ายในวันที่ 2
// ---------------------------------------------------------------------
// โค้ดในไฟล์นี้คัดลอกมาจาก server.js ของ v1 (ส่วนที่ 5.3–6) ตามเดิม
// เปลี่ยนแค่ app.xxx( เป็น router.xxx( และกฎจำนวนเบิกเป็น 1–50 ตามที่ฝ่ายผลิตขอ
// URL ยังเต็ม /api/... เพราะผูกที่รากใน server.js
// แต่ละ route ยังผสม 3 ชั้นไว้ในที่เดียว: รับคำขอ + กฎของงาน + SQL
//
// วิธีย้ายทีละ route (ทำครบหนึ่ง route แล้วรัน tools/check/run.sh ก่อนไป route ถัดไป)
//   1. SQL       → ฟังก์ชันใหม่ใน repositories/requisition.repository.js
//   2. กฎของงาน  → ฟังก์ชันใหม่ใน services/requisition.service.js (ผิดกฎโยน ValidationError ไม่พบโยน NotFoundError)
//                  งานที่ต้องสำเร็จพร้อมกันหลายคำสั่ง ใช้ db.withTransaction
//                  แก้คลังผ่าน part.service (มี takeStock ให้แล้ว) ห้ามเขียน SQL ของตาราง parts ในโมดูลนี้
//   3. รับคำขอ   → route ใหม่ใน routes/requisitions.routes.js (แปลง error เป็น 400/404/500)
//   4. ลบ route นั้นออกจากไฟล์นี้
// ย้ายครบแล้วลบไฟล์นี้ และลบบรรทัด app.use(legacyRoutes) ใน server.js
// =====================================================================

const express = require("express");
const db = require("./db");

const router = express.Router();

// 5.3 แก้จำนวนเบิก (เฉพาะใบที่ยังรออนุมัติ)
router.patch("/api/requisitions/:id", async (req, res) => {
  try {
    // กฎ: จำนวนเบิกต้องเป็นจำนวนเต็ม 1–50 (กฎเดียวกับตอนสร้าง แต่เขียนซ้ำไว้อีกที่)
    const qty = Number(req.body.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
      return res.status(400).json({ error: "จำนวนเบิกต้องเป็นจำนวนเต็ม 1–50" });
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
router.patch("/api/requisitions/:id/status", async (req, res) => {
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
router.delete("/api/requisitions/:id", async (req, res) => {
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

router.get("/api/summary", async (req, res) => {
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

module.exports = router;
