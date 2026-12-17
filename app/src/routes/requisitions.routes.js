// =====================================================================
// ชั้น routes · โมดูล requisition · รับคำขอ HTTP แล้วตอบ
// ---------------------------------------------------------------------
// หน้าที่ของ route มีแค่ 3 อย่าง: อ่านค่าจาก req → เรียก service → แปลงผลเป็น status code
// ไม่มีกฎของงาน และไม่มี SQL ในไฟล์นี้
// ไฟล์นี้ผูกที่ /api ใน server.js · router.post("/requisitions") จึงตอบ POST /api/requisitions
// =====================================================================

const express = require("express");
const requisitionService = require("../services/requisition.service");
const { ValidationError } = require("../errors");

const router = express.Router();

// ดูใบเบิกทั้งหมด
router.get("/requisitions", async (req, res) => {
  try {
    const requisitions = await requisitionService.listRequisitions();
    res.json(requisitions);
  } catch (err) {
    console.error("[api] GET /api/requisitions failed:", err.message);
    res.status(500).json({ error: "เกิดข้อผิดพลาดในระบบ" });
  }
});

// สร้างใบเบิกใหม่
router.post("/requisitions", async (req, res) => {
  try {
    const requisition = await requisitionService.createRequisition(req.body);
    res.status(201).json(requisition);
  } catch (err) {
    if (err instanceof ValidationError) {
      return res.status(400).json({ error: err.message });
    }
    console.error("[api] POST /api/requisitions failed:", err.message);
    res.status(500).json({ error: "เกิดข้อผิดพลาดในระบบ" });
  }
});

module.exports = router;
