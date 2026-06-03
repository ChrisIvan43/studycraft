document.addEventListener("DOMContentLoaded", () => {

  // ===================== SIDEBAR TOGGLE =====================
  const sidebar  = document.getElementById("sidebar");
  const toggleBtn = document.getElementById("toggleBtn");

  if (sidebar && toggleBtn) {
    // Restore collapsed state across page reloads
    if (localStorage.getItem("sidebarCollapsed") === "true") {
      sidebar.classList.add("collapsed");
    }

    toggleBtn.addEventListener("click", () => {
      sidebar.classList.toggle("collapsed");
      localStorage.setItem("sidebarCollapsed", sidebar.classList.contains("collapsed"));
    });
  }

  // ===================== ACTIVE NAV ITEM =====================
  const navItems = document.querySelectorAll(".nav-item");
  navItems.forEach(item => {
    item.addEventListener("click", () => {
      navItems.forEach(n => n.classList.remove("active"));
      item.classList.add("active");
    });
  });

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

  // ===================== SESSION TIMER (localStorage) =====================
  const sessionTimerEl = document.getElementById("sessionTimer");
  const SESSION_KEY = "studycraft_session_start";

  // Set session start if not already set
  if (!localStorage.getItem(SESSION_KEY)) {
    localStorage.setItem(SESSION_KEY, Date.now());
  }

  function updateSessionTimer() {
    if (!sessionTimerEl) return;
    const start   = parseInt(localStorage.getItem(SESSION_KEY), 10);
    const elapsed = Math.floor((Date.now() - start) / 1000);
    const h = Math.floor(elapsed / 3600);
    const m = Math.floor((elapsed % 3600) / 60);
    const s = elapsed % 60;
    sessionTimerEl.textContent = `Session: ${h}h ${m}m ${s}s`;
  }

  // Reset session on logout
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

  // ===================== TODAY'S DATE =====================
  const todayDateEl = document.getElementById("todayDate");
  if (todayDateEl) {
    const now = new Date();
    todayDateEl.textContent = now.toLocaleDateString("en-US", {
      weekday: "long", month: "short", day: "numeric"
    });
  }

  // ===================== XP / LEVEL STATE (localStorage) =====================
  function loadStudyData() {
    const defaults = {
      xp:        0,
      level:     1,
      tasksDone: 12,
      streak:    1
    };
    try {
      return JSON.parse(localStorage.getItem("studycraft_data")) || defaults;
    } catch {
      return defaults;
    }
  }

  function saveStudyData(d) {
    localStorage.setItem("studycraft_data", JSON.stringify(d));
  }

  let data = loadStudyData();

  // ===================== ANALYTICS RENDER =====================
  const analyticsBox = document.getElementById("analyticsBox");

  function renderAnalytics() {
    if (!analyticsBox) return;

    const xpPercent = Math.min(data.xp % 100, 100);

    analyticsBox.innerHTML = `
      <h3>Analytics</h3>

      <div class="stat-row">
        <span class="label">Level</span>
        <span class="value">Lv. ${data.level}</span>
      </div>
      <div class="stat-row">
        <span class="label">Tasks Done</span>
        <span class="value">${data.tasksDone}</span>
      </div>
      <div class="stat-row">
        <span class="label">Total XP</span>
        <span class="value">${data.xp + (data.level - 1) * 100} XP</span>
      </div>

      <div class="xp-section">
        <div class="xp-label">
          <span>XP to next level</span>
          <span>${data.xp % 100}/100</span>
        </div>
        <div class="bar">
          <div class="fill" style="width: ${xpPercent}%"></div>
        </div>
      </div>

      <div class="streak-display">
        <i class="fa-solid fa-fire"></i>
        <span>${data.streak}-day streak</span>
      </div>
    `;
  }

  // ===================== CALENDAR =====================
  const calendarEl     = document.getElementById("miniCalendar");
  const calMonthLabel  = document.getElementById("calMonthLabel");

  function renderCalendar() {
    if (!calendarEl) return;

    const now      = new Date();
    const today    = now.getDate();
    const year     = now.getFullYear();
    const month    = now.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    if (calMonthLabel) {
      calMonthLabel.textContent = now.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    }

    const dayLabels = ["Su","Mo","Tu","We","Th","Fr","Sa"];
    let html = "";

    dayLabels.forEach(d => {
      html += `<div class="cal-header">${d}</div>`;
    });

    for (let i = 0; i < firstDay; i++) {
      html += `<div class="cal-empty"></div>`;
    }

    for (let i = 1; i <= daysInMonth; i++) {
      const cls = i === today ? "today" : "";
      html += `<div class="${cls}">${i}</div>`;
    }

    calendarEl.innerHTML = html;
  }

  // ===================== XP ENGINE (interval) =====================
  // Only gain passive XP from time spent — no random task inflation
  const XP_PER_MINUTE = 2;
  let xpAccumulator  = 0;
  let secondsCounter = 0;

  const liveInterval = setInterval(() => {
    secondsCounter++;
    xpAccumulator++;

    // Award XP every 30 seconds of study
    if (xpAccumulator >= 30) {
      xpAccumulator = 0;
      data.xp += XP_PER_MINUTE;

      if (data.xp >= 100) {
        data.level++;
        data.xp -= 100;
        showToast(`🎉 Level Up! You're now Level ${data.level}!`);
      }

      saveStudyData(data);
      renderAnalytics();
    }

    // Update session timer every second
    updateSessionTimer();

  }, 1000);

  // ===================== NOTIFICATION BUTTON =====================
  const notifBtn = document.getElementById("notifBtn");
  if (notifBtn) {
    notifBtn.addEventListener("click", () => {
      showToast("No new notifications 🔔");
    });
  }

  // ===================== TOAST =====================
  let toastTimeout = null;

  window.showToast = function(msg) {
    const toast   = document.getElementById("toast");
    const toastMsg = document.getElementById("toastMsg");
    if (!toast || !toastMsg) return;

    toastMsg.textContent = msg;
    toast.classList.add("show");

    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toast.classList.remove("show");
    }, 2800);
  };

  // ===================== CLEANUP =====================
  window.addEventListener("beforeunload", () => {
    clearInterval(liveInterval);
  });

  // ===================== INIT =====================
  renderAnalytics();
  renderCalendar();
  updateSessionTimer();

});