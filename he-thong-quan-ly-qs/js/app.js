/* ==========================================================================
   Giao diện & điều hướng ứng dụng
   ========================================================================== */

const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDate(isoDateOrDatetime) {
  if (!isoDateOrDatetime) return "—";
  const d = new Date(isoDateOrDatetime);
  if (isNaN(d.getTime())) return "—";
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}
function periodLabel(t) {
  if (!t.periodKey) return "—";
  const parts = t.periodKey.split("-");
  const year = parts[0];
  const month = parseInt(parts[1], 10);
  if (parts[2]) {
    return `Tháng ${month}/${year} (Tuần ${parts[2].replace("w", "")})`;
  }
  return `Tháng ${month}/${year}`;
}
function formatDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("vi-VN");
}
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function isOverdue(task) {
  return task.dueDate && task.dueDate < todayStr() && task.status !== TASK_STATUS.APPROVED;
}
function formatFileSize(bytes) {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + " KB";
  return (bytes / 1024 / 1024).toFixed(1) + " MB";
}
const MAX_ATTACHMENT_BYTES = 2 * 1024 * 1024;

function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (el.hidden = true), 2600);
}

function openModal(html) {
  $("#modal-box").innerHTML = html;
  $("#modal-backdrop").hidden = false;
}
function closeModal() {
  $("#modal-backdrop").hidden = true;
  $("#modal-box").innerHTML = "";
}
$("#modal-backdrop").addEventListener("click", (e) => {
  if (e.target.id === "modal-backdrop") closeModal();
});

/* ---------------------------- AUTH ---------------------------- */

function currentUser() {
  return Store.getCurrentUser();
}
function isTNQS() {
  const u = currentUser();
  return !!u && u.role === ROLE.TN_QS;
}

function showLogin() {
  $("#login-screen").hidden = false;
  $("#app-shell").hidden = true;
}
function showApp() {
  $("#login-screen").hidden = true;
  $("#app-shell").hidden = false;
  const u = currentUser();
  $("#current-user-label").textContent = `${u.name} (${u.role === ROLE.TN_QS ? "TN QS" : "Chuyên viên"})`;
  renderRoute();
}

$("#login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const username = $("#login-username").value.trim();
  const password = $("#login-password").value;
  const user = Store.findByUsername(username);
  const errEl = $("#login-error");
  if (!user || user.password !== password) {
    errEl.textContent = "Sai tên đăng nhập hoặc mật khẩu.";
    errEl.hidden = false;
    return;
  }
  if (user.status !== "active") {
    errEl.textContent = "Tài khoản này đã ngừng hoạt động.";
    errEl.hidden = false;
    return;
  }
  errEl.hidden = true;
  Store.setCurrentUser(user.id);
  $("#login-form").reset();
  showApp();
});

$("#btn-logout").addEventListener("click", () => {
  Store.logout();
  showLogin();
});

/* ---------------------------- ROUTING ---------------------------- */

const ROUTE_TITLES = {
  dashboard: "Tổng quan",
  "nhan-su": "Nhân sự",
  "cong-viec": "Công việc",
};

function renderRoute() {
  const route = (location.hash || "#dashboard").replace("#", "");
  $$(".nav-link").forEach((a) => a.classList.toggle("active", a.dataset.route === route));
  $("#topbar-title").textContent = ROUTE_TITLES[route] || "";
  const root = $("#view-root");
  if (route === "nhan-su") root.innerHTML = viewNhanSu();
  else if (route === "cong-viec") root.innerHTML = viewCongViec();
  else root.innerHTML = viewDashboard();
  bindRouteEvents(route);
}
window.addEventListener("hashchange", renderRoute);

/* ---------------------------- DASHBOARD ---------------------------- */

function viewDashboard() {
  const users = Store.listUsers();
  const tasks = Store.listTasks();
  const activePersonnel = users.filter((u) => u.status === "active").length;
  const pendingReview = tasks.filter((t) => t.status === TASK_STATUS.PENDING_REVIEW).length;
  const overdue = tasks.filter(isOverdue).length;

  const statusCounts = {};
  Object.keys(TASK_STATUS).forEach((k) => (statusCounts[k] = 0));
  tasks.forEach((t) => (statusCounts[t.status] = (statusCounts[t.status] || 0) + 1));
  const maxCount = Math.max(1, ...Object.values(statusCounts));

  const recentTasks = tasks.slice(0, 6);

  return `
    <div class="stat-grid">
      <div class="stat-card">
        <div class="stat-num">${activePersonnel}</div>
        <div class="stat-label">Nhân sự đang hoạt động</div>
      </div>
      <div class="stat-card">
        <div class="stat-num">${tasks.length}</div>
        <div class="stat-label">Tổng số công việc</div>
      </div>
      <div class="stat-card ${pendingReview > 0 ? "stat-warn" : ""}">
        <div class="stat-num">${pendingReview}</div>
        <div class="stat-label">Việc đang chờ duyệt</div>
      </div>
      <div class="stat-card ${overdue > 0 ? "stat-danger" : ""}">
        <div class="stat-num">${overdue}</div>
        <div class="stat-label">Việc quá hạn</div>
      </div>
    </div>

    <div class="panel">
      <h3>Công việc theo trạng thái</h3>
      <div class="bar-chart">
        ${Object.keys(TASK_STATUS)
          .map((k) => {
            const count = statusCounts[k];
            const pct = Math.round((count / maxCount) * 100);
            return `<div class="bar-row">
              <div class="bar-label">${TASK_STATUS_LABEL[k]}</div>
              <div class="bar-track"><div class="bar-fill bar-${k.toLowerCase()}" style="width:${pct}%"></div></div>
              <div class="bar-count">${count}</div>
            </div>`;
          })
          .join("")}
      </div>
    </div>

    <div class="panel">
      <h3>Công việc cập nhật gần đây</h3>
      ${
        recentTasks.length
          ? `<table class="data-table">
              <thead><tr><th>Tiêu đề</th><th>Người phụ trách</th><th>Trạng thái</th><th>Hạn chót</th></tr></thead>
              <tbody>
                ${recentTasks
                  .map((t) => {
                    const assignee = Store.getUser(t.assignedToId);
                    return `<tr>
                      <td>${escapeHtml(t.title)}</td>
                      <td>${escapeHtml(assignee ? assignee.name : "—")}</td>
                      <td>${statusBadge(t.status)}</td>
                      <td class="${isOverdue(t) ? "text-danger" : ""}">${formatDate(t.dueDate)}</td>
                    </tr>`;
                  })
                  .join("")}
              </tbody>
            </table>`
          : `<p class="empty-text">Chưa có công việc nào.</p>`
      }
    </div>
  `;
}

/* ---------------------------- BADGES ---------------------------- */

function statusBadge(status) {
  return `<span class="badge badge-${status.toLowerCase()}">${TASK_STATUS_LABEL[status]}</span>`;
}
function priorityBadge(p) {
  return `<span class="badge badge-prio-${p.toLowerCase()}">${PRIORITY_LABEL[p]}</span>`;
}

/* ---------------------------- NHÂN SỰ ---------------------------- */

let nhanSuFilter = { q: "", dept: "", status: "" };

function viewNhanSu() {
  const all = Store.listUsers();
  const depts = Array.from(new Set(all.map((u) => u.department).filter(Boolean)));
  const filtered = all.filter((u) => {
    if (nhanSuFilter.q) {
      const q = nhanSuFilter.q.toLowerCase();
      if (!u.name.toLowerCase().includes(q) && !(u.position || "").toLowerCase().includes(q)) return false;
    }
    if (nhanSuFilter.dept && u.department !== nhanSuFilter.dept) return false;
    if (nhanSuFilter.status && u.status !== nhanSuFilter.status) return false;
    return true;
  });

  return `
    <div class="toolbar">
      <input type="text" id="ns-search" class="input" placeholder="Tìm theo tên hoặc chức vụ..." value="${escapeHtml(nhanSuFilter.q)}" />
      <select id="ns-filter-dept" class="input">
        <option value="">-- Tất cả phòng ban --</option>
        ${depts.map((d) => `<option value="${escapeHtml(d)}" ${nhanSuFilter.dept === d ? "selected" : ""}>${escapeHtml(d)}</option>`).join("")}
      </select>
      <select id="ns-filter-status" class="input">
        <option value="">-- Tất cả trạng thái --</option>
        <option value="active" ${nhanSuFilter.status === "active" ? "selected" : ""}>Đang hoạt động</option>
        <option value="inactive" ${nhanSuFilter.status === "inactive" ? "selected" : ""}>Ngừng hoạt động</option>
      </select>
      ${isTNQS() ? `<button id="ns-add-btn" class="btn btn-primary">+ Thêm nhân sự</button>` : ""}
    </div>

    <table class="data-table">
      <thead>
        <tr><th>Họ tên</th><th>Chức vụ</th><th>Phòng ban</th><th>Liên hệ</th><th>Tài khoản</th><th>Trạng thái</th><th></th></tr>
      </thead>
      <tbody>
        ${
          filtered.length
            ? filtered
                .map(
                  (u) => `<tr>
              <td><a href="#" class="link ns-view" data-id="${u.id}">${escapeHtml(u.name)}</a></td>
              <td>${escapeHtml(u.position || "—")}</td>
              <td>${escapeHtml(u.department || "—")}</td>
              <td>${escapeHtml(u.phone || u.email || "—")}</td>
              <td>${u.hasLogin ? `<span class="badge badge-approved">${u.role === ROLE.TN_QS ? "TN QS" : "CV"}</span>` : `<span class="badge badge-draft">Không</span>`}</td>
              <td>${u.status === "active" ? '<span class="badge badge-approved">Hoạt động</span>' : '<span class="badge badge-rejected">Ngừng</span>'}</td>
              <td class="row-actions">
                ${isTNQS() ? `<button class="btn btn-sm ns-edit" data-id="${u.id}">Sửa</button>
                <button class="btn btn-sm btn-danger ns-del" data-id="${u.id}">Xoá</button>` : ""}
              </td>
            </tr>`
                )
                .join("")
            : `<tr><td colspan="7" class="empty-text">Không có nhân sự phù hợp.</td></tr>`
        }
      </tbody>
    </table>
  `;
}

function userFormHtml(user) {
  const u = user || {};
  return `
    <h3>${user ? "Sửa thông tin nhân sự" : "Thêm nhân sự"}</h3>
    <form id="user-form">
      <label>Họ tên <input type="text" name="name" required value="${escapeHtml(u.name || "")}" /></label>
      <label>Chức vụ <input type="text" name="position" value="${escapeHtml(u.position || "")}" /></label>
      <label>Phòng ban <input type="text" name="department" value="${escapeHtml(u.department || "")}" /></label>
      <label>Số điện thoại <input type="text" name="phone" value="${escapeHtml(u.phone || "")}" /></label>
      <label>Email <input type="email" name="email" value="${escapeHtml(u.email || "")}" /></label>
      <label>Trạng thái
        <select name="status">
          <option value="active" ${u.status !== "inactive" ? "selected" : ""}>Đang hoạt động</option>
          <option value="inactive" ${u.status === "inactive" ? "selected" : ""}>Ngừng hoạt động</option>
        </select>
      </label>
      <label class="checkbox-row">
        <input type="checkbox" name="hasLogin" id="uf-haslogin" ${u.hasLogin ? "checked" : ""} />
        Cấp tài khoản đăng nhập hệ thống
      </label>
      <div id="uf-login-fields" class="${u.hasLogin ? "" : "hidden"}">
        <label>Tên đăng nhập <input type="text" name="username" value="${escapeHtml(u.username || "")}" /></label>
        <label>Mật khẩu <input type="text" name="password" value="${escapeHtml(u.password || "")}" placeholder="${user ? "để trống nếu giữ nguyên" : ""}" /></label>
        <label>Vai trò
          <select name="role">
            <option value="${ROLE.CV}" ${u.role === ROLE.CV ? "selected" : ""}>Chuyên viên (CV)</option>
            <option value="${ROLE.TN_QS}" ${u.role === ROLE.TN_QS ? "selected" : ""}>Trưởng nhóm Quản sát (TN QS)</option>
          </select>
        </label>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-outline" id="uf-cancel">Huỷ</button>
        <button type="submit" class="btn btn-primary">Lưu</button>
      </div>
    </form>
  `;
}

function bindUserForm(editingId) {
  const box = $("#modal-box");
  const haslogin = $("#uf-haslogin", box);
  haslogin.addEventListener("change", () => {
    $("#uf-login-fields", box).classList.toggle("hidden", !haslogin.checked);
  });
  $("#uf-cancel", box).addEventListener("click", closeModal);
  $("#user-form", box).addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const patch = {
      name: fd.get("name").trim(),
      position: fd.get("position").trim(),
      department: fd.get("department").trim(),
      phone: fd.get("phone").trim(),
      email: fd.get("email").trim(),
      status: fd.get("status"),
    };
    if (fd.get("hasLogin")) {
      patch.username = fd.get("username").trim();
      const pw = fd.get("password").trim();
      patch.role = fd.get("role");
      if (pw) patch.password = pw;
    } else {
      patch.username = "";
      patch.password = "";
      patch.role = null;
    }
    if (patch.username) {
      const existing = Store.findByUsername(patch.username);
      if (existing && existing.id !== editingId) {
        alert("Tên đăng nhập đã tồn tại, vui lòng chọn tên khác.");
        return;
      }
    }
    if (patch.username && !patch.password && !editingId) {
      alert("Vui lòng đặt mật khẩu cho tài khoản mới.");
      return;
    }
    if (editingId) {
      Store.updateUser(editingId, patch);
      toast("Đã cập nhật nhân sự.");
    } else {
      Store.addUser(patch);
      toast("Đã thêm nhân sự mới.");
    }
    closeModal();
    renderRoute();
  });
}

function userDetailHtml(user) {
  const tasks = Store.listTasks().filter((t) => t.assignedToId === user.id);
  return `
    <h3>${escapeHtml(user.name)}</h3>
    <div class="detail-grid">
      <div><strong>Chức vụ:</strong> ${escapeHtml(user.position || "—")}</div>
      <div><strong>Phòng ban:</strong> ${escapeHtml(user.department || "—")}</div>
      <div><strong>SĐT:</strong> ${escapeHtml(user.phone || "—")}</div>
      <div><strong>Email:</strong> ${escapeHtml(user.email || "—")}</div>
      <div><strong>Trạng thái:</strong> ${user.status === "active" ? "Đang hoạt động" : "Ngừng hoạt động"}</div>
      <div><strong>Tài khoản:</strong> ${user.hasLogin ? `${escapeHtml(user.username)} (${user.role === ROLE.TN_QS ? "TN QS" : "CV"})` : "Không có"}</div>
    </div>
    <h4>Công việc được giao (${tasks.length})</h4>
    ${
      tasks.length
        ? `<table class="data-table"><thead><tr><th>Tiêu đề</th><th>Trạng thái</th><th>Hạn chót</th></tr></thead>
            <tbody>${tasks
              .map(
                (t) =>
                  `<tr><td>${escapeHtml(t.title)}</td><td>${statusBadge(t.status)}</td><td>${formatDate(t.dueDate)}</td></tr>`
              )
              .join("")}</tbody></table>`
        : `<p class="empty-text">Chưa có công việc nào.</p>`
    }
    <div class="modal-actions"><button class="btn btn-outline" id="ud-close">Đóng</button></div>
  `;
}

function bindRouteEvents(route) {
  if (route === "nhan-su") {
    $("#ns-search").addEventListener("input", (e) => {
      nhanSuFilter.q = e.target.value;
      renderRoute();
    });
    $("#ns-filter-dept").addEventListener("change", (e) => {
      nhanSuFilter.dept = e.target.value;
      renderRoute();
    });
    $("#ns-filter-status").addEventListener("change", (e) => {
      nhanSuFilter.status = e.target.value;
      renderRoute();
    });
    const addBtn = $("#ns-add-btn");
    if (addBtn)
      addBtn.addEventListener("click", () => {
        openModal(userFormHtml(null));
        bindUserForm(null);
      });
    $$(".ns-view").forEach((a) =>
      a.addEventListener("click", (e) => {
        e.preventDefault();
        const user = Store.getUser(a.dataset.id);
        openModal(userDetailHtml(user));
        $("#ud-close").addEventListener("click", closeModal);
      })
    );
    $$(".ns-edit").forEach((btn) =>
      btn.addEventListener("click", () => {
        const user = Store.getUser(btn.dataset.id);
        openModal(userFormHtml(user));
        bindUserForm(user.id);
      })
    );
    $$(".ns-del").forEach((btn) =>
      btn.addEventListener("click", () => {
        const user = Store.getUser(btn.dataset.id);
        if (confirm(`Xoá nhân sự "${user.name}"? Hành động này không thể hoàn tác.`)) {
          Store.deleteUser(user.id);
          toast("Đã xoá nhân sự.");
          renderRoute();
        }
      })
    );
  }

  if (route === "cong-viec") {
    $("#cv-search").addEventListener("input", (e) => {
      congViecFilter.q = e.target.value;
      renderRoute();
    });
    $("#cv-filter-period").addEventListener("change", (e) => {
      congViecFilter.period = e.target.value;
      renderRoute();
    });
    $("#cv-filter-assignee").addEventListener("change", (e) => {
      congViecFilter.assignee = e.target.value;
      renderRoute();
    });
    $("#cv-filter-assigner").addEventListener("change", (e) => {
      congViecFilter.assigner = e.target.value;
      renderRoute();
    });
    $("#cv-filter-status").addEventListener("change", (e) => {
      congViecFilter.status = e.target.value;
      renderRoute();
    });
    const addBtn = $("#cv-add-btn");
    if (addBtn)
      addBtn.addEventListener("click", () => {
        openModal(taskFormHtml(null));
        bindTaskForm(null);
      });
    const genBtn = $("#cv-gen-btn");
    if (genBtn)
      genBtn.addEventListener("click", () => {
        openModal(generateTasksHtml());
        bindGenForm();
      });
    const tplBtn = $("#cv-tpl-btn");
    if (tplBtn)
      tplBtn.addEventListener("click", () => {
        openModal(templateConfigHtml());
        bindTemplateConfig();
      });
    $$(".cv-view").forEach((a) =>
      a.addEventListener("click", (e) => {
        e.preventDefault();
        openTaskDetail(a.dataset.id);
      })
    );
    $$(".cv-edit").forEach((btn) =>
      btn.addEventListener("click", () => {
        const task = Store.getTask(btn.dataset.id);
        openModal(taskFormHtml(task));
        bindTaskForm(task.id);
      })
    );
    $$(".cv-del").forEach((btn) =>
      btn.addEventListener("click", () => {
        const task = Store.getTask(btn.dataset.id);
        if (confirm(`Xoá công việc "${task.title}"? Hành động này không thể hoàn tác.`)) {
          Store.deleteTask(task.id);
          toast("Đã xoá công việc.");
          renderRoute();
        }
      })
    );
  }
}

/* ---------------------------- CÔNG VIỆC ---------------------------- */

let congViecFilter = { q: "", period: "", assignee: "", assigner: "", status: "" };

function viewCongViec() {
  const all = Store.listTasks();
  const users = Store.listUsers();
  const periods = Array.from(new Set(all.map((t) => t.periodKey).filter(Boolean))).sort().reverse();
  const filtered = all.filter((t) => {
    if (congViecFilter.q && !t.title.toLowerCase().includes(congViecFilter.q.toLowerCase())) return false;
    if (congViecFilter.period && t.periodKey !== congViecFilter.period) return false;
    if (congViecFilter.assignee && t.assignedToId !== congViecFilter.assignee) return false;
    if (congViecFilter.assigner && t.assignedById !== congViecFilter.assigner) return false;
    if (congViecFilter.status && t.status !== congViecFilter.status) return false;
    return true;
  });
  const me = currentUser();
  const visible = isTNQS() ? filtered : filtered.filter((t) => t.assignedToId === me.id || t.assignedById === me.id);

  return `
    ${
      isTNQS()
        ? `<div class="toolbar">
             <button id="cv-add-btn" class="btn btn-primary">+ Giao việc mới</button>
             <button id="cv-gen-btn" class="btn btn-outline">🔁 Tạo báo cáo định kỳ</button>
             <button id="cv-tpl-btn" class="btn btn-outline">⚙ Người phụ trách định kỳ</button>
           </div>`
        : ""
    }

    <table class="data-table">
      <thead>
        <tr><th>Nội dung</th><th>Kỳ báo cáo</th><th>Người phụ trách</th><th>Người giao</th><th>Trạng thái</th><th>Hạn chót</th><th></th></tr>
        <tr class="filter-row">
          <td><input type="text" id="cv-search" class="input input-sm" placeholder="Tìm nội dung..." value="${escapeHtml(congViecFilter.q)}" /></td>
          <td>
            <select id="cv-filter-period" class="input input-sm">
              <option value="">-- Tất cả --</option>
              ${periods.map((p) => `<option value="${p}" ${congViecFilter.period === p ? "selected" : ""}>${periodLabel({ periodKey: p })}</option>`).join("")}
            </select>
          </td>
          <td>
            <select id="cv-filter-assignee" class="input input-sm">
              <option value="">-- Tất cả --</option>
              ${users.map((u) => `<option value="${u.id}" ${congViecFilter.assignee === u.id ? "selected" : ""}>${escapeHtml(u.name)}</option>`).join("")}
            </select>
          </td>
          <td>
            <select id="cv-filter-assigner" class="input input-sm">
              <option value="">-- Tất cả --</option>
              ${users.map((u) => `<option value="${u.id}" ${congViecFilter.assigner === u.id ? "selected" : ""}>${escapeHtml(u.name)}</option>`).join("")}
            </select>
          </td>
          <td>
            <select id="cv-filter-status" class="input input-sm">
              <option value="">-- Tất cả --</option>
              ${Object.keys(TASK_STATUS)
                .map((k) => `<option value="${k}" ${congViecFilter.status === k ? "selected" : ""}>${TASK_STATUS_LABEL[k]}</option>`)
                .join("")}
            </select>
          </td>
          <td></td>
          <td></td>
        </tr>
      </thead>
      <tbody>
        ${
          visible.length
            ? visible
                .map((t) => {
                  const assignee = Store.getUser(t.assignedToId);
                  const assigner = Store.getUser(t.assignedById);
                  return `<tr>
                <td>${t.templateId ? '<span title="Công việc định kỳ">🔁</span> ' : ""}<a href="#" class="link cv-view" data-id="${t.id}">${escapeHtml(t.title)}</a>${(t.attachments || []).length ? ` <span title="${t.attachments.length} tệp đính kèm">📎${t.attachments.length}</span>` : ""}</td>
                <td>${periodLabel(t)}</td>
                <td>${escapeHtml(assignee ? assignee.name : "—")}</td>
                <td>${escapeHtml(assigner ? assigner.name : "—")}</td>
                <td>${statusBadge(t.status)}</td>
                <td class="${isOverdue(t) ? "text-danger" : ""}">${formatDate(t.dueDate)}${isOverdue(t) ? " ⚠" : ""}</td>
                <td class="row-actions">
                  ${isTNQS() ? `<button class="btn btn-sm cv-edit" data-id="${t.id}">Sửa</button>
                  <button class="btn btn-sm btn-danger cv-del" data-id="${t.id}">Xoá</button>` : ""}
                </td>
              </tr>`;
                })
                .join("")
            : `<tr><td colspan="7" class="empty-text">Không có công việc phù hợp.</td></tr>`
        }
      </tbody>
    </table>
  `;
}

function templateConfigHtml() {
  const templates = Store.listTemplates();
  const users = Store.listUsers().filter((u) => u.status === "active");
  return `
    <h3>Người phụ trách báo cáo định kỳ</h3>
    <p class="empty-text" style="text-align:left;padding:0 0 10px">Chọn người phụ trách cho từng loại báo cáo. Khi bấm "Tạo báo cáo định kỳ", hệ thống sẽ tự gán công việc theo danh sách này.</p>
    <div class="tpl-list">
      ${templates
        .map(
          (t) => `<div class="tpl-row">
            <div class="tpl-name">${t.order}. ${escapeHtml(t.title)}<br /><span class="tpl-schedule">${t.weekly ? "Hàng tuần (thứ 6), 4 tuần/tháng" : `Ngày ${t.dueDay} hàng tháng`}</span></div>
            <select class="tpl-assignee" data-tpl="${t.id}">
              <option value="">-- Chưa gán --</option>
              ${users.map((u) => `<option value="${u.id}" ${t.assignedToId === u.id ? "selected" : ""}>${escapeHtml(u.name)}</option>`).join("")}
            </select>
          </div>`
        )
        .join("")}
    </div>
    <div class="modal-actions"><button class="btn btn-outline" id="tplc-close">Đóng</button></div>
  `;
}

function bindTemplateConfig() {
  const box = $("#modal-box");
  $("#tplc-close", box).addEventListener("click", closeModal);
  $$(".tpl-assignee", box).forEach((sel) => {
    sel.addEventListener("change", () => {
      Store.setTemplateAssignee(sel.dataset.tpl, sel.value || null);
      toast("Đã lưu người phụ trách.");
    });
  });
}

function generateTasksHtml() {
  const now = new Date();
  const defaultVal = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
  return `
    <h3>Tạo công việc định kỳ theo tháng</h3>
    <form id="gen-form">
      <label>Chọn tháng <input type="month" name="ym" value="${defaultVal}" required /></label>
      <p class="empty-text" style="text-align:left;padding:0">Hệ thống sẽ tạo công việc cho 13 loại báo cáo định kỳ (11 mục hàng tháng + 2 mục hàng tuần × 4 tuần) theo đúng mốc ngày quy định, gán theo người phụ trách đã cấu hình ở mục "⚙ Người phụ trách định kỳ". Công việc đã tạo trước đó cho tháng này sẽ không bị tạo trùng.</p>
      <div class="modal-actions">
        <button type="button" class="btn btn-outline" id="gen-cancel">Huỷ</button>
        <button type="submit" class="btn btn-primary">Tạo công việc</button>
      </div>
    </form>
  `;
}

function bindGenForm() {
  const box = $("#modal-box");
  $("#gen-cancel", box).addEventListener("click", closeModal);
  $("#gen-form", box).addEventListener("submit", (e) => {
    e.preventDefault();
    const val = new FormData(e.target).get("ym");
    const [y, m] = val.split("-").map(Number);
    const count = Store.generateMonthlyTasks(y, m, currentUser().id);
    closeModal();
    toast(count > 0 ? `Đã tạo ${count} công việc định kỳ cho tháng ${m}/${y}.` : `Tháng ${m}/${y} đã có đủ công việc định kỳ, không tạo thêm.`);
    renderRoute();
  });
}

function taskFormHtml(task) {
  const t = task || {};
  const users = Store.listUsers().filter((u) => u.status === "active");
  return `
    <h3>${task ? "Sửa công việc" : "Giao việc mới"}</h3>
    <form id="task-form">
      <label>Tiêu đề <input type="text" name="title" required value="${escapeHtml(t.title || "")}" /></label>
      <label>Mô tả <textarea name="description" rows="3">${escapeHtml(t.description || "")}</textarea></label>
      <label>Người phụ trách
        <select name="assignedToId" required>
          ${users.map((u) => `<option value="${u.id}" ${t.assignedToId === u.id ? "selected" : ""}>${escapeHtml(u.name)}</option>`).join("")}
        </select>
      </label>
      <label>Mức ưu tiên
        <select name="priority">
          <option value="LOW" ${t.priority === "LOW" ? "selected" : ""}>Thấp</option>
          <option value="MEDIUM" ${!t.priority || t.priority === "MEDIUM" ? "selected" : ""}>Trung bình</option>
          <option value="HIGH" ${t.priority === "HIGH" ? "selected" : ""}>Cao</option>
        </select>
      </label>
      <label>Hạn chót <input type="date" name="dueDate" value="${t.dueDate || ""}" /></label>
      ${
        !task
          ? `<label>Trạng thái ban đầu
              <select name="status">
                <option value="${TASK_STATUS.IN_PROGRESS}" selected>Giao ngay (Đang làm)</option>
                <option value="${TASK_STATUS.DRAFT}">Lưu nháp (chưa giao)</option>
              </select>
            </label>`
          : ""
      }
      <div class="modal-actions">
        <button type="button" class="btn btn-outline" id="tf-cancel">Huỷ</button>
        <button type="submit" class="btn btn-primary">Lưu</button>
      </div>
    </form>
  `;
}

function bindTaskForm(editingId) {
  const box = $("#modal-box");
  $("#tf-cancel", box).addEventListener("click", closeModal);
  $("#task-form", box).addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const patch = {
      title: fd.get("title").trim(),
      description: fd.get("description").trim(),
      assignedToId: fd.get("assignedToId"),
      priority: fd.get("priority"),
      dueDate: fd.get("dueDate") || null,
    };
    const me = currentUser();
    if (editingId) {
      Store.updateTask(editingId, patch);
      toast("Đã cập nhật công việc.");
    } else {
      patch.assignedById = me.id;
      patch.status = fd.get("status");
      const newTask = Store.addTask(patch);
      Store.addLog({
        taskId: newTask.id,
        userId: me.id,
        fromStatus: null,
        toStatus: newTask.status,
        comment: newTask.status === TASK_STATUS.IN_PROGRESS ? "Giao việc." : "Lưu nháp.",
      });
      toast("Đã tạo công việc.");
    }
    closeModal();
    renderRoute();
  });
}

function openTaskDetail(taskId) {
  const t = Store.getTask(taskId);
  if (!t) return;
  renderTaskDetailModal(t);
}

function renderTaskDetailModal(t) {
  const assignee = Store.getUser(t.assignedToId);
  const assigner = Store.getUser(t.assignedById);
  const logs = Store.logsForTask(t.id);
  const me = currentUser();
  const canAct = isTNQS() || me.id === t.assignedToId;

  let actions = "";
  if (t.status === TASK_STATUS.DRAFT && isTNQS()) {
    actions += `<button class="btn btn-primary" id="act-assign">Giao việc</button>`;
  }
  if (t.status === TASK_STATUS.IN_PROGRESS && canAct) {
    actions += `<button class="btn btn-primary" id="act-submit">Nộp duyệt</button>`;
  }
  if (t.status === TASK_STATUS.PENDING_REVIEW && isTNQS()) {
    actions += `<button class="btn btn-primary" id="act-approve">Duyệt</button>
                <button class="btn btn-danger" id="act-reject">Từ chối</button>`;
  }
  if (t.status === TASK_STATUS.REJECTED && canAct) {
    actions += `<button class="btn btn-primary" id="act-rework">Làm lại</button>`;
  }

  openModal(`
    <h3>${escapeHtml(t.title)}</h3>
    <div class="detail-grid">
      <div><strong>Người phụ trách:</strong> ${escapeHtml(assignee ? assignee.name : "—")}</div>
      <div><strong>Người giao:</strong> ${escapeHtml(assigner ? assigner.name : "—")}</div>
      <div><strong>Kỳ báo cáo:</strong> ${periodLabel(t)}</div>
      <div><strong>Ưu tiên:</strong> ${priorityBadge(t.priority)}</div>
      <div><strong>Trạng thái:</strong> ${statusBadge(t.status)}</div>
      <div><strong>Hạn chót:</strong> <span class="${isOverdue(t) ? "text-danger" : ""}">${formatDate(t.dueDate)}</span></div>
      <div><strong>Cập nhật:</strong> ${formatDateTime(t.updatedAt)}</div>
    </div>
    ${t.description ? `<p class="task-desc">${escapeHtml(t.description)}</p>` : ""}
    <div class="modal-actions">${actions}</div>

    <h4>Tệp đính kèm</h4>
    <ul class="attach-list">
      ${
        (t.attachments || []).length
          ? t.attachments
              .map(
                (a) => `<li>
                  <a href="${a.dataUrl}" download="${escapeHtml(a.name)}" class="link">${escapeHtml(a.name)}</a>
                  <span class="attach-meta">${formatFileSize(a.size)} · ${formatDateTime(a.uploadedAt)}</span>
                  ${canAct ? `<button class="btn btn-sm btn-danger att-del" data-att="${a.id}">Xoá</button>` : ""}
                </li>`
              )
              .join("")
          : `<li class="empty-text">Chưa có tệp đính kèm.</li>`
      }
    </ul>
    ${
      canAct
        ? `<div class="attach-upload">
            <input type="file" id="attach-input" />
            <button class="btn btn-sm btn-outline" id="attach-upload-btn" type="button">Đính kèm file</button>
          </div>
          <p class="empty-text" style="text-align:left;padding:6px 0 0">Tối đa 2MB/file (do giới hạn lưu trữ trình duyệt).</p>`
        : ""
    }

    <h4>Lịch sử</h4>
    <ul class="log-list">
      ${
        logs.length
          ? logs
              .map((l) => {
                const u = Store.getUser(l.userId);
                return `<li>
                  <strong>${escapeHtml(u ? u.name : "—")}</strong> ·
                  ${formatDateTime(l.createdAt)} —
                  ${l.fromStatus ? TASK_STATUS_LABEL[l.fromStatus] + " → " : ""}${TASK_STATUS_LABEL[l.toStatus]}
                  ${l.comment ? `<br /><em>${escapeHtml(l.comment)}</em>` : ""}
                </li>`;
              })
              .join("")
          : `<li class="empty-text">Chưa có lịch sử.</li>`
      }
    </ul>
    <div class="modal-actions"><button class="btn btn-outline" id="td-close">Đóng</button></div>
  `);

  $("#td-close").addEventListener("click", closeModal);

  const uploadBtn = $("#attach-upload-btn");
  if (uploadBtn)
    uploadBtn.addEventListener("click", () => {
      const input = $("#attach-input");
      const file = input.files[0];
      if (!file) {
        alert("Chọn một file trước.");
        return;
      }
      if (file.size > MAX_ATTACHMENT_BYTES) {
        alert("File vượt quá 2MB, vui lòng chọn file nhỏ hơn.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        Store.addAttachment(t.id, {
          name: file.name,
          size: file.size,
          type: file.type,
          dataUrl: reader.result,
          uploadedBy: currentUser().id,
        });
        downloadFileToDisk(file, file.name);
        toast("Đã đính kèm file và tải một bản về máy (thư mục Downloads).");
        renderTaskDetailModal(Store.getTask(t.id));
        renderRoute();
      };
      reader.onerror = () => alert("Không đọc được file, vui lòng thử lại.");
      reader.readAsDataURL(file);
    });

  $$(".att-del").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (confirm("Xoá tệp đính kèm này?")) {
        Store.deleteAttachment(t.id, btn.dataset.att);
        toast("Đã xoá tệp đính kèm.");
        renderTaskDetailModal(Store.getTask(t.id));
        renderRoute();
      }
    });
  });

  const transition = (toStatus, comment) => {
    Store.updateTask(t.id, { status: toStatus });
    Store.addLog({ taskId: t.id, userId: currentUser().id, fromStatus: t.status, toStatus, comment: comment || "" });
    closeModal();
    renderRoute();
    toast("Đã cập nhật trạng thái công việc.");
  };

  const assignBtn = $("#act-assign");
  if (assignBtn) assignBtn.addEventListener("click", () => transition(TASK_STATUS.IN_PROGRESS, "Giao việc."));

  const submitBtn = $("#act-submit");
  if (submitBtn) submitBtn.addEventListener("click", () => transition(TASK_STATUS.PENDING_REVIEW, "Nộp duyệt."));

  const approveBtn = $("#act-approve");
  if (approveBtn) approveBtn.addEventListener("click", () => transition(TASK_STATUS.APPROVED, "Đã duyệt."));

  const rejectBtn = $("#act-reject");
  if (rejectBtn)
    rejectBtn.addEventListener("click", () => {
      const comment = prompt("Lý do từ chối (bắt buộc):", "");
      if (comment === null) return;
      if (!comment.trim()) {
        alert("Vui lòng nhập lý do từ chối.");
        return;
      }
      transition(TASK_STATUS.REJECTED, comment.trim());
    });

  const reworkBtn = $("#act-rework");
  if (reworkBtn) reworkBtn.addEventListener("click", () => transition(TASK_STATUS.IN_PROGRESS, "Làm lại."));
}

/* ---------------------------- XUẤT / NHẬP DỮ LIỆU ---------------------------- */

function downloadFileToDisk(blobOrFile, filename) {
  const url = URL.createObjectURL(blobOrFile);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

$("#btn-export").addEventListener("click", () => {
  const json = Store.exportJson();
  const blob = new Blob([json], { type: "application/json" });
  downloadFileToDisk(blob, `qs-hr-data-${todayStr()}.json`);
  toast("Đã xuất dữ liệu.");
});

$("#btn-import").addEventListener("click", () => $("#import-file-input").click());
$("#import-file-input").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      if (!confirm("Nhập dữ liệu sẽ THAY THẾ toàn bộ dữ liệu hiện tại trên máy này. Tiếp tục?")) return;
      Store.importJson(reader.result);
      toast("Đã nhập dữ liệu thành công.");
      showApp();
    } catch (err) {
      alert("Lỗi khi nhập dữ liệu: " + err.message);
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

/* ---------------------------- KHỞI ĐỘNG ---------------------------- */

document.addEventListener("DOMContentLoaded", () => {
  const u = currentUser();
  if (u) showApp();
  else showLogin();
});
