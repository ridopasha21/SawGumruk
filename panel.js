// Only the non-sensitive theme setting is persisted. No case data leaves the page.
const themeButton = document.querySelector('[data-theme-toggle]');
const savedKey = 'saw-gumruk-theme';
const system = matchMedia('(prefers-color-scheme: dark)');
let choice;
try { choice = localStorage.getItem(savedKey); } catch {}
function update() {
  const theme = ['dark','light'].includes(choice) ? choice : (system.matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = theme;
  if (themeButton) {
    const label = theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç';
    themeButton.setAttribute('aria-label', label);
    themeButton.title = label;
    themeButton.querySelector('[data-theme-text]').textContent = theme === 'dark' ? 'Açık tema' : 'Koyu tema';
  }
}
system.addEventListener('change', update);
themeButton?.addEventListener('click', () => {
  choice = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem(savedKey, choice); } catch {}
  update();
});
update();
