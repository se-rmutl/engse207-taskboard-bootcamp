// =====================================================================
// การเชื่อมต่อฐานข้อมูล (ย้ายมาจาก server.js ของ v1 ส่วนที่ 1)
// ---------------------------------------------------------------------
// ทั้งแอปใช้ Pool ตัวเดียวนี้ · ไฟล์ที่ require ไฟล์นี้ได้มีแค่ชั้น repositories
// ชั้น services ใช้ได้อย่างเดียวคือ withTransaction (ดูด้านล่าง)
// (และ legacy.routes.js ที่รอย้าย กับ /api/health ใน server.js)
// ค่าทั้งหมดมาจาก environment ที่ docker-compose.yml ส่งเข้ามา
// =====================================================================

const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || "partsreq",
  password: process.env.DB_PASSWORD || "partsreq_dev",
  database: process.env.DB_NAME || "partsreq",
  max: 10,
  connectionTimeoutMillis: 3000,
});

// ฐานข้อมูลหลุดระหว่างทาง ไม่ให้ทั้งแอปล้ม ให้คำขอถัดไปเชื่อมใหม่เอง
pool.on("error", (err) => console.error("[db] connection error:", err.message));

// คำสั่ง SQL ทั่วไป (ไม่อยู่ใน transaction)
function query(text, params) {
  return pool.query(text, params);
}

// ---------------------------------------------------------------------
// withTransaction · ทำหลายคำสั่งให้ "สำเร็จทั้งหมด หรือไม่เกิดเลย"
// ใน v1 ส่วนที่ 5.4 เขียน BEGIN / COMMIT / ROLLBACK เองทุกบรรทัด
// ที่นี่รวมไว้ที่เดียว: service ส่งงานเข้ามาเป็นฟังก์ชัน ได้ tx (การเชื่อมต่อของรายการนี้) ไปใช้
//
//   await db.withTransaction(async (tx) => {
//     ... repository.xxx(..., tx)   ทุกคำสั่งที่ส่ง tx ไป อยู่ในรายการเดียวกัน
//   });
//
// งานจบปกติ → COMMIT · มี error ใด ๆ (รวม ValidationError) → ROLLBACK แล้วโยน error ต่อ
// ---------------------------------------------------------------------
async function withTransaction(work) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

// ขอการเชื่อมต่อแบบเดียวกับ v1 (db.connect()) · ใช้เฉพาะ legacy.routes.js ที่รอย้าย
// ย้ายครบแล้วลบฟังก์ชันนี้ได้ โค้ดใหม่ให้ใช้ withTransaction แทน
function connect() {
  return pool.connect();
}

module.exports = { query, withTransaction, connect };
