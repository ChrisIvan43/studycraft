document.addEventListener("DOMContentLoaded", () => {

  // ===================== GREETING BADGE =====================
  const badge = document.getElementById("greetingBadge");
  if (badge) {
    const hour = new Date().getHours();
    const greet =
      hour < 12 ? " Good Morning" :
      hour < 18 ? " Good Afternoon" :
                  " Good Evening";

    let i = 0;
    badge.textContent = "";
    function typeBadge() {
      if (i < greet.length) {
        badge.textContent += greet.charAt(i++);
        setTimeout(typeBadge, 45);
      }
    }
    typeBadge();
  }

  // ===================== CAROUSEL =====================
  const forms        = document.getElementById("forms");
  const showRegister = document.getElementById("showRegister");
  const showLogin    = document.getElementById("showLogin");

  showRegister?.addEventListener("click", (e) => {
    e.preventDefault();
    forms.style.transform = "translateX(-50%)";
  });

  showLogin?.addEventListener("click", (e) => {
    e.preventDefault();
    forms.style.transform = "translateX(0)";
  });

  // ===================== TOGGLE PASSWORD =====================
  document.querySelectorAll(".toggle-pass").forEach(btn => {
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.dataset.target);
      const icon  = btn.querySelector("i");
      if (!input) return;
      if (input.type === "password") {
        input.type = "text";
        icon.className = "fa-solid fa-eye-slash";
      } else {
        input.type = "password";
        icon.className = "fa-solid fa-eye";
      }
    });
  });

  // ===================== VALIDATION HELPERS =====================
  function setError(groupId, errId, msg) {
    document.getElementById(groupId)?.classList.add("error");
    document.getElementById(groupId)?.classList.remove("success");
    const err = document.getElementById(errId);
    if (err) err.textContent = msg;
  }

  function setSuccess(groupId, errId) {
    document.getElementById(groupId)?.classList.remove("error");
    document.getElementById(groupId)?.classList.add("success");
    const err = document.getElementById(errId);
    if (err) err.textContent = "";
  }

  // Clear errors on input
  document.querySelectorAll(".input-wrap input").forEach(input => {
    input.addEventListener("input", () => {
      const group = input.closest(".input-group");
      if (group) {
        group.classList.remove("error");
        const err = group.querySelector(".field-error");
        if (err) err.textContent = "";
      }
    });
  });

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  // Read a cookie value by name
  function getCookie(name) {
    const v = document.cookie.match('(^|;)\\s*' + name + '\\s*=\\s*([^;]+)');
    return v ? v.pop() : '';
  }

  // ===================== PASSWORD STRENGTH =====================
  const regPassword   = document.getElementById("regPassword");
  const strengthWrap  = document.getElementById("strengthWrap");
  const strengthLabel = document.getElementById("strengthLabel");
  const segs          = [
    document.getElementById("seg1"),
    document.getElementById("seg2"),
    document.getElementById("seg3"),
    document.getElementById("seg4"),
  ];

  const levels = [
    { label: "Too Short", color: "#ff5c5c", fill: 1 },
    { label: "Weak",      color: "#ff5c5c", fill: 1 },
    { label: "Fair",      color: "#ffb347", fill: 2 },
    { label: "Good",      color: "#4f7cff", fill: 3 },
    { label: "Strong",    color: "#00d68f", fill: 4 },
  ];

  if (regPassword) {
    regPassword.addEventListener("input", () => {
      const val = regPassword.value;

      if (!val) {
        if (strengthWrap) strengthWrap.style.display = "none";
        return;
      }

      if (strengthWrap) strengthWrap.style.display = "flex";

      let score = 0;
      if (val.length >= 6)               score++;
      if (val.length >= 10)              score++;
      if (/[A-Z]/.test(val))             score++;
      if (/[0-9]/.test(val))             score++;
      if (/[^A-Za-z0-9]/.test(val))     score++;

      const lvlIdx = Math.min(Math.floor(score * 0.9), levels.length - 1);
      const level  = levels[lvlIdx];

      segs.forEach((seg, i) => {
        if (!seg) return;
        seg.style.background = i < level.fill ? level.color : "#e5e7eb";
      });

      if (strengthLabel) {
        strengthLabel.textContent = level.label;
        strengthLabel.style.color = level.color;
      }
    });
  }

  // ===================== BUTTON LOADER =====================
  function showLoader(btn) {
    btn.disabled = true;
    btn.querySelector(".btn-text").style.display   = "none";
    btn.querySelector(".btn-loader").style.display = "flex";
  }

  function hideLoader(btn) {
    btn.disabled = false;
    btn.querySelector(".btn-text").style.display   = "flex";
    btn.querySelector(".btn-loader").style.display = "none";
  }

  // ===================== LOGIN FORM =====================
  const loginForm = document.getElementById("loginForm");
  const loginBtn  = document.getElementById("loginBtn");

  loginForm?.addEventListener("submit", (e) => {
    e.preventDefault();

    const email    = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    let   valid    = true;

    if (!email) {
      setError("loginEmailGroup", "loginEmailErr", "Email is required.");
      valid = false;
    } else if (!isValidEmail(email)) {
      setError("loginEmailGroup", "loginEmailErr", "Enter a valid email address.");
      valid = false;
    } else {
      setSuccess("loginEmailGroup", "loginEmailErr");
    }

    if (!password) {
      setError("loginPassGroup", "loginPassErr", "Password is required.");
      valid = false;
    } else {
      setSuccess("loginPassGroup", "loginPassErr");
    }

    if (!valid) return;

    showLoader(loginBtn);

    const formData = new URLSearchParams();
    formData.append("email", email);
    formData.append("password", password);

    // attach CSRF token from cookie if available
    function getCookie(name) {
      const v = document.cookie.match('(^|;)\\s*' + name + '\\s*=\\s*([^;]+)');
      return v ? v.pop() : '';
    }

    const csrf = getCookie('XSRF-TOKEN');

    fetch("../backend/php/login.php", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", "X-CSRF-Token": csrf },
      credentials: "include",
      body: formData.toString()
    })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        const userName = data.user.name.split(' ')[0];
        showToast(`Welcome back, ${userName}! 🎉`);

        setTimeout(() => {
          if (data.user.role === 'admin') {
            window.location.href = "../adminframeset.php";
          } else if (data.user.role === 'teacher') {
            window.location.href = "../teacherframeset.php";
          } else {
            window.location.href = "../userframeset.php";
          }
        }, 800);
      } else {
        setError("loginPassGroup", "loginPassErr", data.message || "Invalid email or password.");
        hideLoader(loginBtn);
      }
    })
    .catch(err => {
      console.error("Login error:", err);
      setError("loginPassGroup", "loginPassErr", "Server error. Please try again.");
      hideLoader(loginBtn);
    });
  });

  // ===================== REGISTER FORM =====================
  const registerForm = document.getElementById("registerForm");
  const registerBtn  = document.getElementById("registerBtn");

  registerForm?.addEventListener("submit", (e) => {
    e.preventDefault();

    const name    = document.getElementById("regName").value.trim();
    const email   = document.getElementById("regEmail").value.trim();
    const phone   = document.getElementById("regPhone") ? document.getElementById("regPhone").value.trim() : "";
    const role    = document.getElementById("regRole") ? document.getElementById("regRole").value : "student";
    const pass    = document.getElementById("regPassword").value;
    const confirm = document.getElementById("regConfirm").value;
    const agreed  = document.getElementById("agreeTerms").checked;
    let   valid   = true;

    if (!name) {
      setError("regNameGroup", "regNameErr", "Full name is required.");
      valid = false;
    } else if (name.length < 2) {
      setError("regNameGroup", "regNameErr", "Name must be at least 2 characters.");
      valid = false;
    } else {
      setSuccess("regNameGroup", "regNameErr");
    }

    if (!email) {
      setError("regEmailGroup", "regEmailErr", "Email is required.");
      valid = false;
    } else if (!isValidEmail(email)) {
      setError("regEmailGroup", "regEmailErr", "Enter a valid email address.");
      valid = false;
    } else {
      setSuccess("regEmailGroup", "regEmailErr");
    }

    if (!phone) {
      setError("regPhoneGroup", "regPhoneErr", "Phone number is required.");
      valid = false;
    } else if (!/^\d{11}$/.test(phone)) {
      setError("regPhoneGroup", "regPhoneErr", "Enter an 11-digit phone number (digits only).");
      valid = false;
    } else {
      setSuccess("regPhoneGroup", "regPhoneErr");
    }

    if (!role) {
      setError("regRoleGroup", "regRoleErr", "Select a role.");
      valid = false;
    } else {
      setSuccess("regRoleGroup", "regRoleErr");
    }

    if (!pass) {
      setError("regPassGroup", "regPassErr", "Password is required.");
      valid = false;
    } else if (pass.length < 6) {
      setError("regPassGroup", "regPassErr", "Password must be at least 6 characters.");
      valid = false;
    } else {
      setSuccess("regPassGroup", "regPassErr");
    }

    if (!confirm) {
      setError("regConfirmGroup", "regConfirmErr", "Please confirm your password.");
      valid = false;
    } else if (pass !== confirm) {
      setError("regConfirmGroup", "regConfirmErr", "Passwords do not match.");
      valid = false;
    } else {
      setSuccess("regConfirmGroup", "regConfirmErr");
    }

    if (!agreed) {
      showToast("⚠️ Please agree to the Terms of Service.");
      valid = false;
    }

    if (!valid) return;

    showLoader(registerBtn);

    const formData = new URLSearchParams();
    formData.append("fullname", name);
    formData.append("email", email);
    formData.append("phone", phone);
    formData.append("role", role);
    formData.append("password", pass);
    formData.append("confirm_password", confirm);

    const csrf = getCookie('XSRF-TOKEN');
    fetch("../backend/php/register.php", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", "X-CSRF-Token": csrf },
      credentials: "include",
      body: formData.toString()
    })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        showToast("Account created! Please login. 🎉");
        registerForm.reset();
        if (strengthWrap) strengthWrap.style.display = "none";
        setTimeout(() => {
          forms.style.transform = "translateX(0)";
        }, 1000);
      } else {
        setError("regEmailGroup", "regEmailErr", data.message || "Registration failed.");
        hideLoader(registerBtn);
      }
    })
    .catch(err => {
      console.error("Register error:", err);
      setError("regEmailGroup", "regEmailErr", "Server error. Please try again.");
      hideLoader(registerBtn);
    });
  });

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