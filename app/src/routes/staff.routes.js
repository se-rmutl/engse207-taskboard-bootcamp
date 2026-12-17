// =====================================================================
// ชั้น routes · โมดูล staff
// =====================================================================

const express = require("express");
const staffService = require("../services/staff.service");

const router = express.Router();

// รายชื่อพนักงาน (ใช้เติมช่องเลือกผู้เบิกและผู้อนุมัติบนหน้าเว็บ)
router.get("/staff", async (req, res) => {
  try {
    const staff = await staffService.listStaff();
    res.json(staff);
  } catch (err) {
    console.error("[api] GET /api/staff failed:", err.message);
    res.status(500).json({ error: "เกิดข้อผิดพลาดในระบบ" });
  }
});

module.exports = router;
