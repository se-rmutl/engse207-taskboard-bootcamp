// =====================================================================
// ชั้น repositories · โมดูล staff · คำสั่ง SQL ของตาราง staff
// ---------------------------------------------------------------------
// กติกาโมดูล: โมดูลอื่นห้าม require ไฟล์นี้ตรง ๆ ให้เรียกผ่าน staff.service
// =====================================================================

const db = require("../db");

// รายชื่อพนักงานทั้งหมด (มาจาก v1 ส่วนที่ 4)
async function findAll() {
  const result = await db.query("SELECT id, name, role FROM staff ORDER BY id");
  return result.rows;
}

module.exports = { findAll };
