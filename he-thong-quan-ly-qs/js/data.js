/* ==========================================================================
   Lớp dữ liệu: lưu trong localStorage của trình duyệt.
   Không có server thật — mật khẩu ở đây KHÔNG phải cơ chế bảo mật, chỉ dùng
   để phân chia giao diện/quyền thao tác theo vai trò trên cùng một máy.
   ========================================================================== */

const DB_KEY = "qs_hr_app_v1";

const ROLE = { TN_QS: "TN_QS", CV: "CV" };
const TASK_STATUS = {
  DRAFT: "DRAFT",
  IN_PROGRESS: "IN_PROGRESS",
  PENDING_REVIEW: "PENDING_REVIEW",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
};
const TASK_STATUS_LABEL = {
  DRAFT: "Nháp",
  IN_PROGRESS: "Đang làm",
  PENDING_REVIEW: "Chờ duyệt",
  APPROVED: "Đã duyệt",
  REJECTED: "Bị từ chối",
};
const PRIORITY_LABEL = { LOW: "Thấp", MEDIUM: "Trung bình", HIGH: "Cao" };

// Lịch 13 báo cáo/kế hoạch định kỳ hàng tháng theo bảng của TN QS.
// Các mục 12,13 lặp lại hàng tuần (thứ 6) x4 tuần trong tháng thay vì 1 mốc ngày cố định.
const REPORT_TEMPLATES = [
  { id: "tpl1", order: 1, title: "KH Dự trù vật tư - Ngày M5", dueDay: 28 },
  { id: "tpl2", order: 2, title: "KH MB CNCH - Ngày 12", dueDay: 8 },
  { id: "tpl3", order: 3, title: "KH Dự trù vật tư - Ngày 20", dueDay: 13 },
  { id: "tpl4", order: 4, title: "BC tình trạng HS CNCH", dueDay: 14 },
  { id: "tpl5", order: 5, title: "Dự chi", dueDay: 15, extraFields: ["Tình trạng", "Giá trị"] },
  { id: "tpl6", order: 6, title: "KH MB CNCH - Ngày 25", dueDay: 20 },
  { id: "tpl7", order: 7, title: "Dự Phòng", dueDay: 24 },
  { id: "tpl8", order: 8, title: "BCSL hàng tháng", dueDay: 24 },
  { id: "tpl9", order: 9, title: "KH Đánh giá hiệu quả", dueDay: 25 },
  { id: "tpl10", order: 10, title: "BC tình trạng HS CNCH (cuối tháng)", dueDay: 27 },
  { id: "tpl11", order: 11, title: "Đánh giá hiệu quả", dueDay: 28 },
  { id: "tpl12", order: 12, title: "Báo cáo tuần", weekly: true },
  { id: "tpl13", order: 13, title: "Báo cáo TQT", weekly: true },
];

function uid(prefix) {
  return prefix + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
function nowIso() {
  return new Date().toISOString();
}
function pad2(n) {
  return String(n).padStart(2, "0");
}
function ymd(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}
function daysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}
function fridaysOfMonth(year, month) {
  const fridays = [];
  const d = new Date(year, month - 1, 1);
  while (d.getMonth() === month - 1) {
    if (d.getDay() === 5) fridays.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return fridays;
}

function seedData() {
  const users = [
    {
      id: "u_tnqs",
      name: "Phạm Thế Hiếu",
      username: "tnqs",
      password: "tnqs123",
      role: ROLE.TN_QS,
      email: "phamthehieu789@gmail.com",
      phone: "",
      department: "Ban điều hành",
      position: "Trưởng nhóm Quản sát",
      status: "active",
      hasLogin: true,
      createdAt: nowIso(),
    },
    {
      id: "u_cv1",
      name: "CV1 - Soạn thảo & Báo cáo",
      username: "cv1",
      password: "cv123",
      role: ROLE.CV,
      email: "",
      phone: "",
      department: "Văn phòng",
      position: "Chuyên viên Soạn thảo & Báo cáo",
      status: "active",
      hasLogin: true,
      createdAt: nowIso(),
    },
    {
      id: "u_cv2",
      name: "CV2 - Nghiên cứu & Tổng hợp",
      username: "cv2",
      password: "cv123",
      role: ROLE.CV,
      email: "",
      phone: "",
      department: "Văn phòng",
      position: "Chuyên viên Nghiên cứu & Tổng hợp",
      status: "active",
      hasLogin: true,
      createdAt: nowIso(),
    },
    {
      id: "u_cv3",
      name: "CV3 - Rà soát & Kiểm soát",
      username: "cv3",
      password: "cv123",
      role: ROLE.CV,
      email: "",
      phone: "",
      department: "Văn phòng",
      position: "Chuyên viên Rà soát & Kiểm soát chất lượng",
      status: "active",
      hasLogin: true,
      createdAt: nowIso(),
    },
  ];

  const tasks = [
    {
      id: "t_demo1",
      title: "Soạn báo cáo tiến độ tuần",
      description: "Tổng hợp tiến độ công việc trong tuần và gửi báo cáo cho TN QS.",
      assignedToId: "u_cv1",
      assignedById: "u_tnqs",
      status: TASK_STATUS.IN_PROGRESS,
      priority: "MEDIUM",
      dueDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
      createdAt: nowIso(),
      updatedAt: nowIso(),
    },
  ];

  const taskLogs = [
    {
      id: uid("log"),
      taskId: "t_demo1",
      userId: "u_tnqs",
      fromStatus: null,
      toStatus: TASK_STATUS.IN_PROGRESS,
      comment: "Giao việc ban đầu (dữ liệu mẫu).",
      createdAt: nowIso(),
    },
  ];

  return { users, tasks, taskLogs, currentUserId: null, templateAssignees: {} };
}

function normalizeDB(db) {
  if (!db.templateAssignees) db.templateAssignees = {};
  if (!Array.isArray(db.taskLogs)) db.taskLogs = [];
  return db;
}

function loadDB() {
  const raw = localStorage.getItem(DB_KEY);
  if (!raw) {
    const fresh = seedData();
    saveDB(fresh);
    return fresh;
  }
  try {
    return normalizeDB(JSON.parse(raw));
  } catch (e) {
    const fresh = seedData();
    saveDB(fresh);
    return fresh;
  }
}

function saveDB(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

const Store = {
  get() {
    return loadDB();
  },
  set(db) {
    saveDB(db);
  },

  // ---- Users / Nhân sự ----
  listUsers() {
    return this.get().users.slice().sort((a, b) => a.name.localeCompare(b.name, "vi"));
  },
  getUser(id) {
    return this.get().users.find((u) => u.id === id) || null;
  },
  findByUsername(username) {
    return this.get().users.find((u) => u.username === username) || null;
  },
  addUser(user) {
    const db = this.get();
    const newUser = Object.assign(
      { id: uid("u"), createdAt: nowIso(), status: "active", hasLogin: !!user.username },
      user
    );
    db.users.push(newUser);
    this.set(db);
    return newUser;
  },
  updateUser(id, patch) {
    const db = this.get();
    const idx = db.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    db.users[idx] = Object.assign({}, db.users[idx], patch, { hasLogin: !!(patch.username ?? db.users[idx].username) });
    this.set(db);
    return db.users[idx];
  },
  deleteUser(id) {
    const db = this.get();
    db.users = db.users.filter((u) => u.id !== id);
    this.set(db);
  },

  // ---- Tasks / Công việc ----
  listTasks() {
    return this.get().tasks.slice().sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  },
  getTask(id) {
    return this.get().tasks.find((t) => t.id === id) || null;
  },
  addTask(task) {
    const db = this.get();
    const newTask = Object.assign(
      { id: uid("t"), createdAt: nowIso(), updatedAt: nowIso() },
      task
    );
    db.tasks.push(newTask);
    this.set(db);
    return newTask;
  },
  updateTask(id, patch) {
    const db = this.get();
    const idx = db.tasks.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    db.tasks[idx] = Object.assign({}, db.tasks[idx], patch, { updatedAt: nowIso() });
    this.set(db);
    return db.tasks[idx];
  },
  deleteTask(id) {
    const db = this.get();
    db.tasks = db.tasks.filter((t) => t.id !== id);
    db.taskLogs = db.taskLogs.filter((l) => l.taskId !== id);
    this.set(db);
  },

  // ---- Tệp đính kèm ----
  addAttachment(taskId, attachment) {
    const db = this.get();
    const idx = db.tasks.findIndex((t) => t.id === taskId);
    if (idx === -1) return null;
    if (!Array.isArray(db.tasks[idx].attachments)) db.tasks[idx].attachments = [];
    const att = Object.assign({ id: uid("att"), uploadedAt: nowIso() }, attachment);
    db.tasks[idx].attachments.push(att);
    db.tasks[idx].updatedAt = nowIso();
    this.set(db);
    return att;
  },
  deleteAttachment(taskId, attachmentId) {
    const db = this.get();
    const idx = db.tasks.findIndex((t) => t.id === taskId);
    if (idx === -1) return;
    db.tasks[idx].attachments = (db.tasks[idx].attachments || []).filter((a) => a.id !== attachmentId);
    db.tasks[idx].updatedAt = nowIso();
    this.set(db);
  },

  // ---- Mẫu báo cáo định kỳ ----
  listTemplates() {
    const db = this.get();
    const assignees = db.templateAssignees || {};
    return REPORT_TEMPLATES.map((t) => Object.assign({}, t, { assignedToId: assignees[t.id] || null }));
  },
  setTemplateAssignee(templateId, userId) {
    const db = this.get();
    if (!db.templateAssignees) db.templateAssignees = {};
    db.templateAssignees[templateId] = userId || null;
    this.set(db);
  },
  generateMonthlyTasks(year, month, actingUserId) {
    const db = this.get();
    if (!db.templateAssignees) db.templateAssignees = {};
    const existingKeys = new Set(db.tasks.filter((t) => t.templateId).map((t) => t.templateId + "|" + t.periodKey));
    let created = 0;

    REPORT_TEMPLATES.forEach((tpl) => {
      const assignedToId = db.templateAssignees[tpl.id] || actingUserId;
      if (tpl.weekly) {
        fridaysOfMonth(year, month)
          .slice(0, 4)
          .forEach((d, idx) => {
            const periodKey = `${year}-${pad2(month)}-w${idx + 1}`;
            if (existingKeys.has(tpl.id + "|" + periodKey)) return;
            const task = {
              id: uid("t"),
              title: `${tpl.title} - Tuần ${idx + 1}`,
              description: "Công việc định kỳ tự động tạo theo lịch báo cáo hàng tuần.",
              assignedToId,
              assignedById: actingUserId,
              status: TASK_STATUS.IN_PROGRESS,
              priority: "MEDIUM",
              dueDate: ymd(d),
              createdAt: nowIso(),
              updatedAt: nowIso(),
              templateId: tpl.id,
              periodKey,
            };
            db.tasks.push(task);
            db.taskLogs.push({
              id: uid("log"),
              taskId: task.id,
              userId: actingUserId,
              fromStatus: null,
              toStatus: task.status,
              comment: "Tự động tạo từ lịch báo cáo định kỳ.",
              createdAt: nowIso(),
            });
            created++;
          });
      } else {
        const periodKey = `${year}-${pad2(month)}`;
        if (existingKeys.has(tpl.id + "|" + periodKey)) return;
        const day = Math.min(tpl.dueDay, daysInMonth(year, month));
        const desc = tpl.extraFields
          ? `Công việc định kỳ tự động tạo. Cần cập nhật: ${tpl.extraFields.join(", ")}.`
          : "Công việc định kỳ tự động tạo theo lịch báo cáo hàng tháng.";
        const task = {
          id: uid("t"),
          title: tpl.title,
          description: desc,
          assignedToId,
          assignedById: actingUserId,
          status: TASK_STATUS.IN_PROGRESS,
          priority: "MEDIUM",
          dueDate: `${year}-${pad2(month)}-${pad2(day)}`,
          createdAt: nowIso(),
          updatedAt: nowIso(),
          templateId: tpl.id,
          periodKey,
        };
        db.tasks.push(task);
        db.taskLogs.push({
          id: uid("log"),
          taskId: task.id,
          userId: actingUserId,
          fromStatus: null,
          toStatus: task.status,
          comment: "Tự động tạo từ lịch báo cáo định kỳ.",
          createdAt: nowIso(),
        });
        created++;
      }
    });

    this.set(db);
    return created;
  },

  // ---- Task logs / Lịch sử ----
  logsForTask(taskId) {
    return this.get()
      .taskLogs.filter((l) => l.taskId === taskId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },
  addLog(log) {
    const db = this.get();
    db.taskLogs.push(Object.assign({ id: uid("log"), createdAt: nowIso() }, log));
    this.set(db);
  },

  // ---- Session ----
  getCurrentUser() {
    const db = this.get();
    if (!db.currentUserId) return null;
    return this.getUser(db.currentUserId);
  },
  setCurrentUser(id) {
    const db = this.get();
    db.currentUserId = id;
    this.set(db);
  },
  logout() {
    const db = this.get();
    db.currentUserId = null;
    this.set(db);
  },

  // ---- Export / Import ----
  exportJson() {
    const db = this.get();
    return JSON.stringify(
      {
        users: db.users,
        tasks: db.tasks,
        taskLogs: db.taskLogs,
        templateAssignees: db.templateAssignees || {},
        exportedAt: nowIso(),
      },
      null,
      2
    );
  },
  importJson(jsonStr) {
    const parsed = JSON.parse(jsonStr);
    if (!Array.isArray(parsed.users) || !Array.isArray(parsed.tasks)) {
      throw new Error("File không đúng định dạng dữ liệu của hệ thống.");
    }
    const db = this.get();
    db.users = parsed.users;
    db.tasks = parsed.tasks;
    db.taskLogs = Array.isArray(parsed.taskLogs) ? parsed.taskLogs : [];
    db.templateAssignees = parsed.templateAssignees && typeof parsed.templateAssignees === "object" ? parsed.templateAssignees : {};
    this.set(db);
  },
};
