export type Theme = "light" | "dark" | "system"

const KEY = "keuangan:theme"
const LIGHT_COLOR = "#b45309"
const DARK_COLOR = "#0b0d0e"

export function getStoredTheme(): Theme {
  try {
    const v = localStorage.getItem(KEY)
    return v === "light" || v === "dark" ? v : "system"
  } catch {
    return "system"
  }
}

export function setStoredTheme(theme: Theme) {
  try {
    if (theme === "system") localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, theme)
  } catch {
    // penyimpanan lokal tidak tersedia; pilihan hanya berlaku selama sesi ini
  }
}

export function resolveTheme(theme: Theme): "light" | "dark" {
  if (theme !== "system") return theme
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

export function applyTheme(theme: Theme) {
  const resolved = resolveTheme(theme)
  document.documentElement.classList.toggle("dark", resolved === "dark")
  // warna bar status/alamat di HP
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", resolved === "dark" ? DARK_COLOR : LIGHT_COLOR)
}