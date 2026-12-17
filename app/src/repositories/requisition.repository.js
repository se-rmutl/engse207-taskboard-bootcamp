// =====================================================================
// ชั้น repositories · โมดูล requisition · คำสั่ง SQL ของตาราง requisitions
// ---------------------------------------------------------------------
// ไฟล์นี้รู้จัก SQL และ PostgreSQL แต่ไม่รู้กฎของงาน และไม่รู้จัก HTTP
// คืนข้อมูลเป็น object ธรรมดา ไม่มีสิ่งใดในนี้ตอบ status code
// ฟังก์ชันที่ต้องทำใน transaction รับ tx เป็นพารามิเตอร์สุดท้าย (ดู db.withTransaction)
// =====================================================================

const db = require("../db");

// ใบเบิกทั้งหมด พร้อมชื่ออะไหล่ ผู้เบิก และผู้อนุมัติ (มาจาก v1 ส่วนที่ 5.1)
async function findAll() {
  const sql = `SELECT r.id, r.part_id, p.name AS part_name, p.unit, r.qty, r.line,
                      r.requester_id, s1.name AS requester_name,
                      r.status, r.approver_id, s2.name AS approver_name, r.created_at
                 FROM requisitions r
                 JOIN parts p ON p.id = r.part_id
                 JOIN staff s1 ON s1.id = r.requester_id
                 LEFT JOIN staff s2 ON s2.id = r.approver_id
                ORDER BY r.id`;
  const result = await db.query(sql);
  return result.rows;
}

// เพิ่มใบเบิกใหม่หนึ่งใบ (มาจาก v1 ส่วนที่ 5.2)
async function insert(requisition) {
  const sql = `INSERT INTO requisitions (part_id, qty, line, requester_id, status)
               VALUES ($1, $2, $3, $4, $5)
               RETURNING id, part_id, qty, line, requester_id, status, created_at`;
  const result = await db.query(sql, [
    requisition.partId,
    requisition.qty,
    requisition.line,
    requisition.requesterId,
    requisition.status,
  ]);
  return result.rows[0];
}

module.exports = { findAll, insert };
