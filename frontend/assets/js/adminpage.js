document.addEventListener("DOMContentLoaded", () => {

  // ===================== SIDEBAR =====================
  const sidebar   = document.getElementById("sidebar");
  const toggleBtn = document.getElementById("toggleBtn");

  if (sidebar && toggleBtn) {
    if (localStorage.getItem("sidebarCollapsed") === "true") {
      sidebar.classList.add("collapsed");
    }
    toggleBtn.addEventListener("click", () => {
      sidebar.classList.toggle("collapsed");
      localStorage.setItem("sidebarCollapsed", sidebar.classList.contains("collapsed"));
    });
  }

  // ===================== SESSION VERIFICATION =====================
  function checkSession() {
    fetch("../backend/php/verify_session.php", {
      method: "GET",
      credentials: "include"
    })
    .then(res => {
      if (!res.ok) throw new Error('Not authenticated');
      return res.json();
    })
    .then(data => {
      if (!data.valid) {
        window.location.href = "../loginpage.php";
      }
    })
    .catch(() => {
      window.location.href = "../loginpage.php";
    });
  }

  checkSession();

  // ===================== SESSION TIMER =====================
  const SESSION_KEY     = "studycraft_admin_session";
  const sessionTimerEl  = document.getElementById("adminSessionTimer");

  if (!localStorage.getItem(SESSION_KEY)) {
    localStorage.setItem(SESSION_KEY, Date.now());
  }

  function updateSessionTimer() {
    if (!sessionTimerEl) return;
    const elapsed = Math.floor((Date.now() - parseInt(localStorage.getItem(SESSION_KEY))) / 1000);
    const h = Math.floor(elapsed / 3600);
    const m = Math.floor((elapsed % 3600) / 60);
    const s = elapsed % 60;
    sessionTimerEl.textContent = `Session: ${h}h ${m}m ${s}s`;
  }

  // ===================== TODAY DATE =====================
  const todayDateEl = document.getElementById("adminTodayDate");
  if (todayDateEl) {
    todayDateEl.textContent = new Date().toLocaleDateString("en-US", {
      weekday: "long", month: "short", day: "numeric"
    });
  }

  // ===================== STAT COUNTER ANIMATION =====================
  function animateCount(el, target, duration = 1200) {
    if (!el) return;
    let start = 0;
    const step = target / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { el.textContent = target; clearInterval(timer); return; }
      el.textContent = Math.floor(start);
    }, 16);
  }

  animateCount(document.getElementById("statUsers"),      248);
  animateCount(document.getElementById("statFlashcards"), 134);
  animateCount(document.getElementById("statQuizzes"),    312);

  // ===================== USER LIST =====================
  const users = [
    { name: "Maria Santos",   email: "maria@email.com",   status: "online",  color: "#4f7cff" },
    { name: "Juan dela Cruz", email: "juan@email.com",    status: "idle",    color: "#00d68f" },
    { name: "Ana Reyes",      email: "ana@email.com",     status: "online",  color: "#a855f7" },
    { name: "Carlo Bautista", email: "carlo@email.com",   status: "offline", color: "#ffb347" },
    { name: "Lea Mendoza",    email: "lea@email.com",     status: "online",  color: "#ff5ca0" },
  ];

  const userList = document.getElementById("userList");
  if (userList) {
    userList.innerHTML = users.map(u => `
      <div class="user-row">
        <div class="user-avatar" style="background:${u.color}20;color:${u.color};">
          ${u.name.charAt(0)}
        </div>
        <div class="user-info">
          <strong>${u.name}</strong>
          <small>${u.email}</small>
        </div>
        <span class="user-status status-${u.status}">
          ${u.status.charAt(0).toUpperCase() + u.status.slice(1)}
        </span>
      </div>
    `).join("");
  }

  // ===================== LIVE ACTIVITY =====================
  const activities = [
    { color: "dot-green",  label: "Maria generated flashcards",       time: "Just now" },
    { color: "dot-blue",   label: "Juan completed a quiz (92%)",       time: "2 min ago" },
    { color: "dot-red",    label: "SQL injection attempt blocked",      time: "5 min ago" },
    { color: "dot-amber",  label: "Ana uploaded Biology notes",         time: "12 min ago" },
    { color: "dot-blue",   label: "Carlo summarized History chapter",   time: "18 min ago" },
    { color: "dot-green",  label: "Lea started new flashcard session",  time: "25 min ago" },
  ];

  const activityList = document.getElementById("activityList");
  if (activityList) {
    activityList.innerHTML = activities.map(a => `
      <div class="activity-row">
        <div class="activity-dot ${a.color}"></div>
        <div class="activity-row-info">
          <strong>${a.label}</strong>
          <small>${a.time}</small>
        </div>
      </div>
    `).join("");
  }

  // ===================== CALENDAR =====================
  function renderCalendar() {
    const calEl    = document.getElementById("miniCalendar");
    const labelEl  = document.getElementById("calMonthLabel");
    if (!calEl) return;

    const now      = new Date();
    const today    = now.getDate();
    const year     = now.getFullYear();
    const month    = now.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    if (labelEl) {
      labelEl.textContent = now.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    }

    const days = ["Su","Mo","Tu","We","Th","Fr","Sa"];
    let html = days.map(d => `<div class="cal-header">${d}</div>`).join("");

    for (let i = 0; i < firstDay; i++) html += `<div></div>`;
    for (let i = 1; i <= daysInMonth; i++) {
      html += `<div class="${i === today ? "today" : ""}">${i}</div>`;
    }

    calEl.innerHTML = html;
  }

  renderCalendar();

  // ===================== LOG PANEL TOGGLE =====================
  const logPanel    = document.getElementById("logPanel");
  const mainContent = document.getElementById("mainContent");
  const toggleLogBtn = document.getElementById("toggleLogBtn");

  function openLog() {
    logPanel.classList.add("open");
    mainContent.classList.add("log-open");
    toggleLogBtn.classList.add("active");
  }

  function closeLog() {
    logPanel.classList.remove("open");
    mainContent.classList.remove("log-open");
    toggleLogBtn.classList.remove("active");
  }

  if (toggleLogBtn) {
    toggleLogBtn.addEventListener("click", () => {
      logPanel.classList.contains("open") ? closeLog() : openLog();
    });
  }

  // Open log when clicking Logs nav item
  const navLogs = document.getElementById("navLogs");
  if (navLogs) {
    navLogs.addEventListener("click", (e) => {
      e.preventDefault();
      openLog();
    });
  }

  // ===================== LOG TABS =====================
  const logTabs = document.querySelectorAll(".log-tab");
  const logBodies = {
    admin:    document.getElementById("adminLogs"),
    user:     document.getElementById("userLogs"),
    security: document.getElementById("securityLogs"),
  };

  logTabs.forEach(tab => {
    tab.addEventListener("click", () => {
      logTabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      Object.keys(logBodies).forEach(key => {
        if (logBodies[key]) {
          logBodies[key].style.display = key === tab.dataset.tab ? "block" : "none";
        }
      });
      updateLogCount(tab.dataset.tab);
    });
  });

  // ===================== LOG DATA =====================
  const logData = {
    admin: [
      { time: "21:45", level: "INFO",    type: "success", msg: "Admin login successful" },
      { time: "21:47", level: "ERROR",   type: "error",   msg: "SQL injection attempt blocked" },
      { time: "21:52", level: "INFO",    type: "success", msg: "User account created: maria@email.com" },
      { time: "22:01", level: "WARN",    type: "warn",    msg: "Multiple failed login attempts — IP: 192.168.1.45" },
      { time: "22:10", level: "INFO",    type: "success", msg: "Flashcard module accessed" },
      { time: "22:15", level: "INFO",    type: "info",    msg: "Quiz generator module accessed" },
      { time: "22:18", level: "ERROR",   type: "error",   msg: "XSS attempt detected and blocked" },
    ],
    user: [
      { time: "21:50", level: "INFO",  type: "info",    msg: "User opened dashboard" },
      { time: "21:53", level: "INFO",  type: "success", msg: "User uploaded Biology.txt (12kb)" },
      { time: "21:55", level: "INFO",  type: "success", msg: "Flashcard set generated — 10 cards" },
      { time: "22:00", level: "INFO",  type: "info",    msg: "User started quiz session" },
      { time: "22:08", level: "INFO",  type: "success", msg: "Quiz submitted — Score: 92%" },
      { time: "22:12", level: "WARN",  type: "warn",    msg: "File upload failed — unsupported format" },
    ],
    security: [
      { time: "21:47", level: "CRIT",  type: "error",   msg: "SQL injection attempt blocked — IP: 203.45.12.8" },
      { time: "22:01", level: "WARN",  type: "warn",    msg: "Brute force detected — 5 failed logins" },
      { time: "22:18", level: "CRIT",  type: "error",   msg: "XSS payload detected in input field" },
    ],
  };

  function renderLogs() {
    Object.keys(logData).forEach(tab => {
      const body = logBodies[tab];
      if (!body) return;
      body.innerHTML = logData[tab].map(l => `
        <div class="log-row ${l.type}">
          <span class="time">${l.time}</span>
          <span class="level">${l.level}</span>
          <span class="msg">${l.msg}</span>
        </div>
      `).join("");
    });
    updateLogCount("admin");
    // Auto-scroll to bottom
    const lc = document.getElementById("logContent");
    if (lc) lc.scrollTop = lc.scrollHeight;
  }

  function updateLogCount(tab) {
    const el = document.getElementById("logCount");
    if (el && logData[tab]) {
      el.textContent = logData[tab].length + " entries";
    }
  }

  renderLogs();

  // ===================== LOG SEARCH FILTER =====================
  const logSearch = document.getElementById("logSearch");
  if (logSearch) {
    logSearch.addEventListener("input", () => {
      const query    = logSearch.value.toLowerCase();
      const activeTab = document.querySelector(".log-tab.active")?.dataset.tab || "admin";
      const body     = logBodies[activeTab];
      if (!body) return;

      const rows = body.querySelectorAll(".log-row");
      rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(query) ? "flex" : "none";
      });
    });
  }

  // ===================== LOG CLEAR =====================
  const logClearBtn = document.getElementById("logClearBtn");
  if (logClearBtn) {
    logClearBtn.addEventListener("click", () => {
      const activeTab = document.querySelector(".log-tab.active")?.dataset.tab || "admin";
      const body = logBodies[activeTab];
      if (body) {
        body.innerHTML = `
          <div style="text-align:center;padding:20px;color:var(--text-dim);font-size:0.8rem;">
            Logs cleared
          </div>`;
        logData[activeTab] = [];
        updateLogCount(activeTab);
        showToast("Logs cleared.");
      }
    });
  }

  // ===================== RESIZE LOG PANEL =====================
  const resizer = document.getElementById("resizeX");
  let isResizing = false;

  if (resizer && logPanel) {
    resizer.addEventListener("mousedown", () => {
      isResizing = true;
      document.body.style.userSelect = "none";
    });

    document.addEventListener("mousemove", (e) => {
      if (!isResizing) return;
      let newWidth = window.innerWidth - e.clientX;
      if (newWidth < 200) newWidth = 200;
      if (newWidth > 600) newWidth = 600;
      logPanel.style.width = newWidth + "px";
    });

    document.addEventListener("mouseup", () => {
      isResizing = false;
      document.body.style.userSelect = "auto";
    });
  }

  // ===================== LOGOUT =====================
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
      logoutBtn.addEventListener("click", async (e) => {
        e.preventDefault();
        const csrf = (document.cookie.match('(^|;)\\s*XSRF-TOKEN\\s*=\\s*([^;]+)')||[]).pop() || '';
        try {
          await fetch('../backend/php/logout.php', { method: 'POST', credentials: 'include', headers: { 'X-CSRF-Token': csrf } });
        } catch (err) {
          console.warn('Logout request failed', err);
        }
        localStorage.removeItem(SESSION_KEY);
        showToast("Logged out. See you soon! 👋");
        setTimeout(() => { window.location.href = "../loginpage.php"; }, 800);
      });
  }

  // ===================== NOTIFICATIONS =====================
  const notifBtn = document.getElementById("notifBtn");
  if (notifBtn) {
    notifBtn.addEventListener("click", () => showToast("2 security alerts need attention! 🛡️"));
  }

  // ===================== LIVE INTERVAL =====================
  setInterval(updateSessionTimer, 1000);
  updateSessionTimer();

  // ===================== TOAST =====================
  let toastTimeout = null;
  window.showToast = function (msg) {
    const toast    = document.getElementById("toast");
    const toastMsg = document.getElementById("toastMsg");
    if (!toast || !toastMsg) return;
    toastMsg.textContent = msg;
    toast.classList.add("show");
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove("show"), 2800);
  };

});