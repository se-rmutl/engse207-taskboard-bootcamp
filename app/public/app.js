// =====================================================================
// ระบบเบิกอะไหล่ · ส่วนหน้าจอ (รันในเบราว์เซอร์)
// เส้นทางหนึ่งรอบ: ผู้ใช้กดปุ่ม (event) → อ่านค่าจากฟอร์ม → fetch ไปที่ API
//                 → ได้ JSON กลับ → เก็บใน state → วาดหน้าจอใหม่ (render)
// =====================================================================

// ---------------------------------------------------------------------
// ส่วนที่ A · state ของหน้าจอ (ข้อมูลที่หน้าจอถืออยู่ตอนนี้)
// ---------------------------------------------------------------------
let requisitions = [];
let parts = [];
let staff = [];

const STATUS = ["pending", "approved", "issued"];

// ---------------------------------------------------------------------
// ส่วนที่ B · เรียก API (คุยกับเซิร์ฟเวอร์ผ่าน HTTP + JSON)
// ---------------------------------------------------------------------
async function request(method, url, data) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: data ? JSON.stringify(data) : undefined,
  });
  if (res.status === 204) return null;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
  return body;
}

const api = {
  listRequisitions: () => request("GET", "/api/requisitions"),
  listParts: () => request("GET", "/api/parts"),
  listStaff: () => request("GET", "/api/staff"),
  summary: () => request("GET", "/api/summary"),
  createRequisition: (data) => request("POST", "/api/requisitions", data),
  changeQty: (id, qty) => request("PATCH", `/api/requisitions/${id}`, { qty }),
  moveRequisition: (id, data) => request("PATCH", `/api/requisitions/${id}/status`, data),
  deleteRequisition: (id) => request("DELETE", `/api/requisitions/${id}`),
};

// ---------------------------------------------------------------------
// ส่วนที่ C · วาดหน้าจอจาก state
// ---------------------------------------------------------------------
const $ = (id) => document.getElementById(id);

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function timeOf(iso) {
  const d = new Date(iso);
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

function renderForm() {
  const chosen = $("part").value;
  $("part").innerHTML = parts
    .map((p) => `<option value="${p.id}">${escapeHtml(p.name)} (เหลือ ${p.stock} ${escapeHtml(p.unit)})</option>`)
    .join("");
  if (chosen) $("part").value = chosen;
  $("requester").innerHTML = staff
    .filter((s) => s.role === "technician")
    .map((s) => `<option value="${s.id}">${escapeHtml(s.name)}</option>`)
    .join("");
}

function leaderOptions() {
  return staff
    .filter((s) => s.role === "leader")
    .map((s) => `<option value="${s.id}">${escapeHtml(s.name)}</option>`)
    .join("");
}

function renderCard(r) {
  let actions = "";
  if (r.status === "pending") {
    actions = `<select data-field="approver" aria-label="ผู้อนุมัติ"><option value="">ผู้อนุมัติ</option>${leaderOptions()}</select>
      <button class="main" data-act="approve">อนุมัติ</button>
      <button data-act="qty">แก้จำนวน</button>
      <button data-act="delete">ลบ</button>`;
  }
  if (r.status === "approved") {
    actions = `<button class="main" data-act="issue">จ่ายของ</button>
      <button data-act="back">◀ ย้อนไปรออนุมัติ</button>
      <button data-act="delete">ลบ</button>`;
  }
  if (r.status === "issued") {
    actions = `<button data-act="delete">ลบ</button>`;
  }
  return `
    <li class="card" data-id="${r.id}">
      <p class="title">${escapeHtml(r.part_name)} <span class="qty">× ${r.qty} ${escapeHtml(r.unit)}</span></p>
      <p class="meta">RQ-${String(r.id).padStart(4, "0")} · ${escapeHtml(r.line)} · ${escapeHtml(r.requester_name)} · ${timeOf(r.created_at)}${r.approver_name ? " · อนุมัติโดย " + escapeHtml(r.approver_name) : ""}</p>
      <div class="actions">${actions}</div>
    </li>`;
}

function renderBoard() {
  STATUS.forEach((status) => {
    const list = requisitions.filter((r) => r.status === status).sort((a, b) => b.id - a.id);
    $("list-" + status).innerHTML = list.length ? list.map(renderCard).join("") : '<li class="empty">ไม่มีใบเบิก</li>';
    $("n-" + status).textContent = list.length + " ใบ";
  });
}

function renderStock() {
  $("stock-rows").innerHTML = parts
    .map((p) => `
      <tr class="${p.stock < p.reorder_point ? "low" : ""}">
        <td class="code">${escapeHtml(p.code)}</td><td>${escapeHtml(p.name)}</td>
        <td class="n">${p.stock} ${escapeHtml(p.unit)}</td><td class="n">${p.reorder_point}</td>
      </tr>`)
    .join("");
}

async function renderSummary() {
  try {
    const s = await api.summary();
    const low = s.low_stock.length ? s.low_stock.map((p) => escapeHtml(p.name)).join(", ") : "ไม่มี";
    $("summary").innerHTML =
      `<span>รออนุมัติ<b>${s.counts.pending}</b></span><span>รอจ่าย<b>${s.counts.approved}</b></span>` +
      `<span>จ่ายแล้ว<b>${s.counts.issued}</b></span><span class="low">ต่ำกว่าจุดสั่งซื้อ<b>${low}</b></span>`;
  } catch (err) {
    $("summary").textContent = "โหลดสรุปไม่ได้: " + err.message;
  }
}

function showBoardError(message) {
  $("board-error").textContent = message || "";
}

async function reload() {
  try {
    requisitions = await api.listRequisitions();
    parts = await api.listParts();
    renderBoard();
    renderStock();
    renderForm();
    showBoardError("");
  } catch (err) {
    showBoardError("โหลดรายการใบเบิกไม่ได้: " + err.message);
  }
  renderSummary();
}

// ---------------------------------------------------------------------
// ส่วนที่ D · รับ event จากผู้ใช้
// ---------------------------------------------------------------------
$("req-form").addEventListener("submit", async (event) => {
  event.preventDefault();              // ไม่ให้เบราว์เซอร์โหลดหน้าใหม่
  $("form-error").textContent = "";
  try {
    await api.createRequisition({
      partId: $("part").value,
      qty: $("qty").value,
      line: $("line").value,
      requesterId: $("requester").value,
    });
    $("qty").value = "1";
    await reload();
  } catch (err) {
    $("form-error").textContent = err.message;   // แสดงข้อความใต้ฟอร์ม
  }
});

document.querySelector(".board").addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const card = button.closest(".card");
  const id = card.dataset.id;
  const act = button.dataset.act;
  try {
    if (act === "approve") {
      const approverId = card.querySelector('[data-field="approver"]').value || null;
      await api.moveRequisition(id, { status: "approved", approverId });
    }
    if (act === "back") await api.moveRequisition(id, { status: "pending" });
    if (act === "issue") await api.moveRequisition(id, { status: "issued" });
    if (act === "qty") {
      const current = requisitions.find((r) => String(r.id) === id);
      const qty = prompt("จำนวนเบิกใหม่", current ? current.qty : "");
      if (qty === null) return;
      await api.changeQty(id, qty);
    }
    if (act === "delete") {
      if (!confirm("ลบใบเบิกนี้?")) return;
      await api.deleteRequisition(id);
    }
    await reload();
  } catch (err) {
    showBoardError(err.message);
  }
});

// ---------------------------------------------------------------------
// ส่วนที่ E · เริ่มต้น
// ---------------------------------------------------------------------
(async function start() {
  try {
    staff = await api.listStaff();
  } catch (err) {
    showBoardError("โหลดรายชื่อพนักงานไม่ได้: " + err.message);
  }
  await reload();
})();
