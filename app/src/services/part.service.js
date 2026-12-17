// =====================================================================
// ชั้น services · โมดูล part · กฎของคลังอะไหล่
// ---------------------------------------------------------------------
// "ประตูเดียว" ที่โมดูลอื่นใช้คุยกับคลัง · โมดูล requisition ห้ามแก้ตาราง parts เอง
// =====================================================================

const partRepository = require("../repositories/part.repository");
const { NotFoundError, ValidationError } = require("../errors");

async function listParts() {
  return partRepository.findAll();
}

// ---------------------------------------------------------------------
// takeStock · ตัดยอดคลังเมื่อจ่ายของ (กฎ: คงเหลือต้องพอ)
// ต้องเรียกภายใน transaction ของผู้เรียก จึงรับ tx มาด้วย
// ยังไม่มีใครเรียกฟังก์ชันนี้ใน starter · ใช้ตอนย้าย "เปลี่ยนสถานะ" ออกจาก legacy.routes.js
// ---------------------------------------------------------------------
async function takeStock(partId, qty, tx) {
  const part = await partRepository.findByIdForUpdate(partId, tx);
  if (!part) {
    throw new NotFoundError("ไม่พบอะไหล่นี้");
  }
  if (part.stock < qty) {
    throw new ValidationError(`คงเหลือไม่พอ (${part.name} เหลือ ${part.stock})`);
  }
  await partRepository.decreaseStock(partId, qty, tx);
}

module.exports = { listParts, takeStock };
