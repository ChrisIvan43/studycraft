document.addEventListener('DOMContentLoaded', () => {
  const sidebar       = document.getElementById('sidebar');
  const navItems      = document.querySelectorAll('.app-sidebar .nav-item[data-src]');
  const mainFrame     = document.getElementById('mainFrame');
  const logoutBtn     = document.getElementById('logoutBtn');
  const logoutAction  = document.getElementById('logoutAction');
  const themeToggles  = document.querySelectorAll('[data-theme-toggle]');
  const storedCollapsed = localStorage.getItem('studycraft-sidebar-collapsed');

  if (storedCollapsed === 'true') {
    sidebar.classList.add('collapsed');
  }

  // Avoid storing role in localStorage; rely on server-side session verification

  function setActive(element) {
    navItems.forEach(item => item.classList.toggle('active', item === element));
  }

  navItems.forEach(item => {
    item.addEventListener('click', (event) => {
      event.preventDefault();
      const src = item.dataset.src;
      if (!src || !mainFrame) return;
      mainFrame.src = src;
      setActive(item);
    });
  });

  function getCookieValue(name) {
    return document.cookie.split('; ').reduce((acc, current) => {
      const [key, value] = current.split('=');
      return key === name ? decodeURIComponent(value) : acc;
    }, '');
  }

  async function triggerLogout() {
    const csrf = getCookieValue('XSRF-TOKEN');
    try {
      await fetch('../backend/php/logout.php', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'X-CSRF-Token': csrf,
        },
      });
    } catch (error) {
      console.warn('Logout request failed:', error);
    }
    localStorage.removeItem('studycraft-role');
    window.location.href = 'loginpage.php';
  }

  [logoutBtn, logoutAction].forEach(button => {
    if (button) {
      button.addEventListener('click', (event) => {
        event.preventDefault();
        triggerLogout();
      });
    }
  });

  themeToggles.forEach(toggle => {
    toggle.addEventListener('change', () => {
      localStorage.setItem('studycraft-sidebar-collapsed', sidebar.classList.contains('collapsed'));
    });
  });

  function handleMessage(event) {
    if (!event.data || event.data.type !== 'studycraft-theme') return;
    const frame = document.getElementById('mainFrame');
    if (frame && frame.contentWindow && event.source !== frame.contentWindow) {
      frame.contentWindow.postMessage(event.data, '*');
    }
  }

  window.addEventListener('message', handleMessage);
});
