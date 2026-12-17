// =====================================================================
// ชั้น routes · โมดูล part
// =====================================================================

const express = require("express");
const partService = require("../services/part.service");

const router = express.Router();

// อะไหล่ในคลัง (ใช้เติมช่องเลือกอะไหล่และตารางคลังบนหน้าเว็บ)
router.get("/parts", async (req, res) => {
  try {
    const parts = await partService.listParts();
    res.json(parts);
  } catch (err) {
    console.error("[api] GET /api/parts failed:", err.message);
    res.status(500).json({ error: "เกิดข้อผิดพลาดในระบบ" });
  }
});

module.exports = router;
