// =====================================================================
// ชั้น repositories · โมดูล part · คำสั่ง SQL ของตาราง parts (คลังอะไหล่)
// ---------------------------------------------------------------------
// กติกาโมดูล: โมดูลอื่นห้าม require ไฟล์นี้ตรง ๆ
// ถ้า requisition ต้องใช้หรือแก้ข้อมูลคลัง ให้เรียกผ่าน part.service
// =====================================================================

const db = require("../db");

// อะไหล่ทั้งหมดในคลัง (มาจาก v1 ส่วนที่ 4)
async function findAll() {
  const result = await db.query(
    "SELECT id, code, name, unit, stock, reorder_point FROM parts ORDER BY id"
  );
  return result.rows;
}

// อ่านอะไหล่หนึ่งรายการแล้วล็อกแถวไว้จนจบ transaction (มาจาก v1 ส่วนที่ 5.4)
// FOR UPDATE: ถ้ามีอีกคำขอจะจ่ายอะไหล่ตัวเดียวกันพร้อมกัน ต้องรอให้รายการนี้จบก่อน
async function findByIdForUpdate(id, tx) {
  const result = await tx.query(
    "SELECT id, name, stock FROM parts WHERE id = $1 FOR UPDATE",
    [id]
  );
  return result.rows[0] || null;
}

// ตัดยอดคลัง (มาจาก v1 ส่วนที่ 5.4)
async function decreaseStock(id, qty, tx) {
  await tx.query("UPDATE parts SET stock = stock - $1 WHERE id = $2", [qty, id]);
}

module.exports = { findAll, findByIdForUpdate, decreaseStock };
