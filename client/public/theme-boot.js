(function () {
  try {
    var raw = localStorage.getItem('kawalduit_theme');
    var theme =
      raw === '8bit' || raw === 'black-gothic' || raw === 'gore-brutal' || raw === 'solarpaper'
        ? '8bit'
        : 'aura';
    localStorage.setItem('kawalduit_theme', theme);
    var auraMode = localStorage.getItem('kawalduit_aura_mode') === 'light' ? 'light' : 'dark';
    var isAuraLight = theme === 'aura' && auraMode === 'light';
    var colors = { aura: isAuraLight ? '#F3F7F6' : '#090C0E', '8bit': '#0B090A' };
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'aura') {
      document.documentElement.setAttribute('data-aura-mode', auraMode);
      document.documentElement.classList.toggle('dark', !isAuraLight);
    } else {
      document.documentElement.removeAttribute('data-aura-mode');
      document.documentElement.classList.add('dark');
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', colors[theme]);
  } catch (e) {}
})();
