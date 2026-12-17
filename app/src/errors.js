// =====================================================================
// ชนิดของข้อผิดพลาดที่ชั้น services โยนออกมา
// ---------------------------------------------------------------------
// service ไม่รู้จัก HTTP จึงไม่ตอบ status code เอง แต่โยน error ที่บอกว่า "ผิดแบบไหน"
// ชั้น routes เป็นคนแปลงเป็น status code
//   ValidationError  ข้อมูลที่ส่งมาผิดกฎของงาน       → 400
//   NotFoundError    ไม่พบสิ่งที่ขอ                 → 404
//   error อื่นทั้งหมด  เช่น ฐานข้อมูลหยุด SQL ผิด      → 500 "เกิดข้อผิดพลาดในระบบ"
// =====================================================================

class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ValidationError";
  }
}

class NotFoundError extends Error {
  constructor(message) {
    super(message);
    this.name = "NotFoundError";
  }
}

module.exports = { ValidationError, NotFoundError };
