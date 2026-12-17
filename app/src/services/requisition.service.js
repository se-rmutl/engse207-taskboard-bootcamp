// =====================================================================
// ชั้น services · โมดูล requisition · กฎของงานเบิกอะไหล่อยู่ที่นี่
// ---------------------------------------------------------------------
// ไฟล์นี้ไม่รู้จัก HTTP (ไม่มี req res status code) และไม่มี SQL
// ผิดกฎให้โยน ValidationError · ไม่พบให้โยน NotFoundError · route เป็นคนแปลงเป็น 400/404
// ข้อมูลใบเบิกไปมาผ่าน requisitionRepository เท่านั้น
// ถ้าต้องใช้ข้อมูลคลัง (เช่น ตัดยอดตอนจ่ายของ) ให้เรียก part.service ไม่ใช่ part.repository
// =====================================================================

const requisitionRepository = require("../repositories/requisition.repository");
const { ValidationError } = require("../errors");

// ---------------------------------------------------------------------
// กฎจำนวนเบิก · ที่เดียวในระบบ
// ใน v1 กฎนี้เขียนซ้ำ 2 ที่ใน server.js (ตอนสร้าง และตอนแก้จำนวน)
// ---------------------------------------------------------------------
const QTY_MIN = 1;
const QTY_MAX = 50;

function checkQty(rawQty) {
  const qty = Number(rawQty);
  if (!Number.isInteger(qty) || qty < QTY_MIN || qty > QTY_MAX) {
    throw new ValidationError(`จำนวนเบิกต้องเป็นจำนวนเต็ม ${QTY_MIN}–${QTY_MAX}`);
  }
  return qty;
}

// ---------------------------------------------------------------------
// งานที่ย้ายจาก v1 แล้ว
// ---------------------------------------------------------------------

async function listRequisitions() {
  return requisitionRepository.findAll();
}

async function createRequisition(input) {
  const qty = checkQty(input.qty);
  const partId = Number(input.partId);
  const requesterId = Number(input.requesterId);
  const line = (input.line || "").trim();
  if (!partId || !requesterId || line === "") {
    throw new ValidationError("กรุณาเลือกอะไหล่ ไลน์ และผู้เบิกให้ครบ");
  }
  return requisitionRepository.insert({ partId, qty, line, requesterId, status: "pending" });
}

module.exports = { listRequisitions, createRequisition };
