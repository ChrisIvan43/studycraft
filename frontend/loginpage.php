<?php
require_once __DIR__ . '/../backend/php/init.php';
// CSRF token is generated and set as cookie by init.php
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>StudyCraft — Login</title>
  <link rel="stylesheet" href="assets/css/loginpage.css">
  <link href="https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
</head>

<body>
<div class="page">

  <!-- ===================== LEFT PANEL ===================== -->
  <div class="left-panel">

    <a href="/landingpage.html" class="back-link">
      <i class="fa-solid fa-arrow-left"></i>
      Back to Home
    </a>

    <div class="form-wrap">
      <div class="form-carousel">
        <div class="forms" id="forms">

          <!-- ========== LOGIN SLIDE ========== -->
          <div class="form-slide">

            <div class="brand-top">
              <img src="assets/images/StudyKitLogo.png" alt="StudyCraft" class="brand-logo">
              <span class="brand-name">StudyCraft</span>
            </div>

            <div class="form-heading">
              <div class="greeting-badge" id="greetingBadge"></div>
              <h1>Welcome Back</h1>
              <p>Login to continue your learning journey.</p>
            </div>

            <form id="loginForm" autocomplete="off" novalidate>

              <div class="input-group" id="loginEmailGroup">
                <label for="loginEmail">Email Address</label>
                <div class="input-wrap">
                  <i class="fa-solid fa-envelope input-icon"></i>
                  <input type="email" id="loginEmail" name="email" placeholder="you@email.com" required>
                  <span class="input-status-icon"></span>
                </div>
                <span class="field-error" id="loginEmailErr"></span>
              </div>

              <div class="input-group" id="loginPassGroup">
                <div class="label-row">
                  <label for="loginPassword">Password</label>
                  <a href="#" class="forgot-link">Forgot password?</a>
                </div>
                <div class="input-wrap">
                  <i class="fa-solid fa-lock input-icon"></i>
                  <input type="password" id="loginPassword" name="password" placeholder="Enter your password" required>
                  <button type="button" class="toggle-pass" data-target="loginPassword" aria-label="Toggle password">
                    <i class="fa-solid fa-eye"></i>
                  </button>
                </div>
                <span class="field-error" id="loginPassErr"></span>
              </div>

              <div class="remember-row">
                <label class="checkbox-wrap">
                  <input type="checkbox" id="rememberMe">
                  <span class="checkbox-box"></span>
                  <span>Remember me for 30 days</span>
                </label>
              </div>

              <button type="submit" class="btn-submit" id="loginBtn">
                <span class="btn-text">
                  <i class="fa-solid fa-arrow-right-to-bracket"></i>
                  Login to StudyCraft
                </span>
                <span class="btn-loader" style="display:none;">
                  <i class="fa-solid fa-circle-notch fa-spin"></i>
                  Logging in...
                </span>
              </button>

              <p class="switch-text">
                Don't have an account?
                <a href="#" id="showRegister">Create one free →</a>
              </p>

            </form>
          </div>

          <!-- ========== REGISTER SLIDE ========== -->
          <div class="form-slide">

            <div class="brand-top">
              <img src="assets/images/StudyKitLogo.png" alt="StudyCraft" class="brand-logo">
              <span class="brand-name">StudyCraft</span>
            </div>

            <div class="form-heading">
              <div class="greeting-badge">Join StudyCraft</div>
              <h1>Create Account</h1>
              <p>Start your AI-powered learning journey today.</p>
            </div>

            <form id="registerForm" autocomplete="off" novalidate>

              <div class="input-group" id="regNameGroup">
                <label for="regName">Full Name</label>
                <div class="input-wrap">
                  <i class="fa-solid fa-user input-icon"></i>
                  <input type="text" id="regName" name="fullname" placeholder="Juan dela Cruz" required>
                  <span class="input-status-icon"></span>
                </div>
                <span class="field-error" id="regNameErr"></span>
              </div>

              <div class="input-group" id="regEmailGroup">
                <label for="regEmail">Email Address</label>
                <div class="input-wrap">
                  <i class="fa-solid fa-envelope input-icon"></i>
                  <input type="email" id="regEmail" name="email" placeholder="you@email.com" required>
                  <span class="input-status-icon"></span>
                </div>
                <span class="field-error" id="regEmailErr"></span>
              </div>

              <div class="input-group" id="regPhoneGroup">
                <label for="regPhone">Phone Number</label>
                <div class="input-wrap">
                  <i class="fa-solid fa-phone input-icon"></i>
                  <input type="tel" id="regPhone" name="phone" placeholder="09171234567" maxlength="11" minlength="11" pattern="[0-9]{11}" required>
                  <span class="input-status-icon"></span>
                </div>
                <span class="field-error" id="regPhoneErr"></span>
              </div>

              <div class="input-group" id="regRoleGroup">
                <label for="regRole">Account Type</label>
                <div class="input-wrap">
                  <i class="fa-solid fa-user-gear input-icon"></i>
                  <select id="regRole" name="role" required>
                    <option value="student" selected>Student</option>
                    <option value="teacher">Teacher</option>
                  </select>
                </div>
                <span class="field-error" id="regRoleErr"></span>
              </div>

              <div class="input-group" id="regPassGroup">
                <label for="regPassword">Password</label>
                <div class="input-wrap">
                  <i class="fa-solid fa-lock input-icon"></i>
                  <input type="password" id="regPassword" name="password" placeholder="Create a strong password" required class="password-input">
                  <button type="button" class="toggle-pass" data-target="regPassword" aria-label="Toggle password">
                    <i class="fa-solid fa-eye"></i>
                  </button>
                </div>
                <div class="strength-wrap" id="strengthWrap" style="display:none;">
                  <div class="strength-bars">
                    <div class="strength-seg" id="seg1"></div>
                    <div class="strength-seg" id="seg2"></div>
                    <div class="strength-seg" id="seg3"></div>
                    <div class="strength-seg" id="seg4"></div>
                  </div>
                  <span class="strength-label" id="strengthLabel">Weak</span>
                </div>
                <span class="field-error" id="regPassErr"></span>
              </div>

              <div class="input-group" id="regConfirmGroup">
                <label for="regConfirm">Confirm Password</label>
                <div class="input-wrap">
                  <i class="fa-solid fa-lock input-icon"></i>
                  <input type="password" id="regConfirm" name="confirm_password" placeholder="Repeat your password" required>
                  <button type="button" class="toggle-pass" data-target="regConfirm" aria-label="Toggle password">
                    <i class="fa-solid fa-eye"></i>
                  </button>
                </div>
                <span class="field-error" id="regConfirmErr"></span>
              </div>

              <div class="terms-row">
                <label class="checkbox-wrap">
                  <input type="checkbox" id="agreeTerms" required>
                  <span class="checkbox-box"></span>
                  <span>I agree to the <a href="#" class="terms-link">Terms of Service</a></span>
                </label>
              </div>

              <button type="submit" class="btn-submit" id="registerBtn">
                <span class="btn-text">
                  <i class="fa-solid fa-user-plus"></i>
                  Create My Account
                </span>
                <span class="btn-loader" style="display:none;">
                  <i class="fa-solid fa-circle-notch fa-spin"></i>
                  Creating account...
                </span>
              </button>

              <p class="switch-text">
                Already have an account?
                <a href="#" id="showLogin">Login here →</a>
              </p>

            </form>
          </div>

        </div>
      </div>
    </div>

  </div>

  <!-- ===================== RIGHT PANEL ===================== -->
  <div class="right-panel">

    <div class="rp-orb rp-orb-1"></div>
    <div class="rp-orb rp-orb-2"></div>
    <div class="rp-orb rp-orb-3"></div>
    <div class="rp-grid"></div>

    <div class="rp-content">

      <div class="rp-logo-wrap">
        <img src="assets/images/StudyKitLogo.png" alt="StudyCraft">
      </div>

      <h2>Study Smarter,<br><span class="gradient-text">Not Harder</span></h2>
      <p>Transforms your notes into powerful learning tools — instantly.</p>

      <div class="rp-features">
        <div class="rp-feature">
          <div class="rp-feature-icon blue">
            <i class="fa-solid fa-layer-group"></i>
          </div>
          <div>
            <strong>AI Flashcards</strong>
            <span>Generate cards from any notes</span>
          </div>
        </div>
        <div class="rp-feature">
          <div class="rp-feature-icon purple">
            <i class="fa-solid fa-wand-magic-sparkles"></i>
          </div>
          <div>
            <strong>Quiz Generator</strong>
            <span>MCQ, T/F, Fill in the blank</span>
          </div>
        </div>
        <div class="rp-feature">
          <div class="rp-feature-icon green">
            <i class="fa-solid fa-file-lines"></i>
          </div>
          <div>
            <strong>Smart Summaries</strong>
            <span>Condense notes into key points</span>
          </div>
        </div>
      </div>

      <div class="rp-stats">
        <div class="rp-stat">
          <strong>500+</strong>
          <span>Students</span>
        </div>
        <div class="rp-stat-div"></div>
        <div class="rp-stat">
          <strong>3</strong>
          <span>AI Tools</span>
        </div>
        <div class="rp-stat-div"></div>
        <div class="rp-stat">
          <strong>98%</strong>
          <span>Satisfied</span>
        </div>
      </div>

    </div>

  </div>

</div>

<!-- TOAST -->
<div class="toast" id="toast">
  <i class="fa-solid fa-circle-check"></i>
  <span id="toastMsg">Done</span>
</div>

<script src="assets/js/loginpage.js"></script>
</body>
</html>