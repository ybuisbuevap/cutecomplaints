(() => {
  const key = 'cc-theme-v1';
  const root = document.documentElement;
  function readTheme() {
    try { return localStorage.getItem(key) === 'classic' ? 'classic' : 'glass'; }
    catch (_) { return 'glass'; }
  }
  function apply(theme) {
    root.dataset.theme = theme === 'classic' ? 'classic' : 'glass';
    const classic = root.dataset.theme === 'classic';
    const button = document.getElementById('themeToggle');
    if (button) {
      const next = classic ? 'Flora' : 'Classic';
      button.querySelector('.theme-name').textContent = next;
      button.title = 'Switch to ' + next + ' theme';
      button.setAttribute('aria-label', button.title);
    }
    const message = document.getElementById('message');
    if (message) message.placeholder = classic ? 'Type your message... (optional if you record audio)' : 'Tell me everything...';
  }
  apply(readTheme());
  document.addEventListener('DOMContentLoaded', () => {
    apply(root.dataset.theme);
    document.getElementById('themeToggle').addEventListener('click', () => {
      const next = root.dataset.theme === 'classic' ? 'glass' : 'classic';
      try { localStorage.setItem(key, next); } catch (_) {}
      apply(next);
    });
  });
  window.addEventListener('storage', event => { if (event.key === key || event.key === null) apply(readTheme()); });
})();
