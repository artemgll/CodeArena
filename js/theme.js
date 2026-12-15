// Выбираем цвета до первого кадра. Настройка темы хранится отдельно от решений.
const systemTheme = matchMedia('(prefers-color-scheme: dark)')
const themeKey = 'codearena.theme'
let preferredTheme
try { preferredTheme = localStorage.getItem(themeKey) } catch {}

function applyTheme() {
  const dark = preferredTheme ? preferredTheme === 'dark' : systemTheme.matches
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]').content = dark ? '#141b29' : '#ffffff'
  const button = document.querySelector('[data-action="theme"]')
  if (button) {
    button.setAttribute('aria-pressed', String(dark))
    button.title = dark ? 'Включить светлую тему' : 'Включить тёмную тему'
  }
}

function toggleTheme() {
  preferredTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
  try { localStorage.setItem(themeKey, preferredTheme) } catch {}
  applyTheme()
}

applyTheme()
systemTheme.addEventListener('change', applyTheme)
window.addEventListener('storage', event => {
  if (event.key === themeKey) {
    preferredTheme = event.newValue
    applyTheme()
  }
})
