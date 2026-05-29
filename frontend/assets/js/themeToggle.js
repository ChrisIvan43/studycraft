// Theme Toggle Functionality
class ThemeToggle {
  constructor() {
    this.role = this.detectRole();
    this.themeKey = `studycraft-theme-${this.role}`;
    this.isDark = this.getStoredTheme() !== 'light';
    this.init();
  }

  detectRole() {
    const path = (window.location.pathname || '').toLowerCase();
    if (path.includes('admindashboard') || path.includes('/users.html') || path.includes('/logs.html')) {
      return 'admin';
    }
    if (path.includes('userdashboard') || path.includes('/frontend/') || path.includes('flashcard.html') || path.includes('quizgenerator.html') || path.includes('summarize.html')) {
      return 'user';
    }
    const storedRole = (localStorage.getItem('studycraft-role') || '').toLowerCase();
    return storedRole === 'admin' ? 'admin' : 'user';
  }

  getStoredTheme() {
    return localStorage.getItem(this.themeKey) || 'dark';
  }

  setStoredTheme(theme) {
    localStorage.setItem(this.themeKey, theme);
  }

  init() {
    this.applyTheme(this.isDark ? 'dark' : 'light', false);
    this.attachListeners();
  }

  applyTheme(theme, broadcast = true) {
    const root = document.documentElement;

    if (theme === 'light') {
      root.setAttribute('data-theme', 'light');
      this.isDark = false;
    } else {
      root.removeAttribute('data-theme');
      this.isDark = true;
    }

    this.updateAllToggles();
    this.setStoredTheme(theme);
    if (broadcast) {
      this.postThemeMessage(theme);
    }
  }

  toggle() {
    this.applyTheme(this.isDark ? 'light' : 'dark');
  }

  attachListeners() {
    const toggles = document.querySelectorAll('[data-theme-toggle]');
    toggles.forEach(toggle => {
      toggle.addEventListener('change', () => this.toggle());
      toggle.checked = !this.isDark;
    });
  }

  updateAllToggles() {
    const toggles = document.querySelectorAll('[data-theme-toggle]');
    toggles.forEach(toggle => {
      toggle.checked = !this.isDark;
    });
  }

  postThemeMessage(theme) {
    if (window.top && window.top !== window) {
      window.top.postMessage({ type: 'studycraft-theme', theme, role: this.role }, '*');
    }
  }

  handleMessage(event) {
    if (!event.data || event.data.type !== 'studycraft-theme') return;
    if (event.data.role && event.data.role !== this.role) return;
    const theme = event.data.theme || 'dark';
    this.applyTheme(theme, false);
  }
}

// Initialize theme toggle when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.studyCraftThemeToggle = new ThemeToggle();
  window.addEventListener('message', (event) => {
    if (window.studyCraftThemeToggle) {
      window.studyCraftThemeToggle.handleMessage(event);
    }
  });
});

window.addEventListener('storage', (event) => {
  if (!window.studyCraftThemeToggle || event.key !== window.studyCraftThemeToggle.themeKey) return;
  const theme = event.newValue || 'dark';
  window.studyCraftThemeToggle.applyTheme(theme, false);
});