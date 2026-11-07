const FLAG = "keuangan:demo"

export const DEMO_USER_ID = "00000000-0000-4000-8000-000000000001"
export const DEMO_EMAIL = "demo@contoh.app"

/** Demo hanya tersedia bila diaktifkan lewat VITE_ENABLE_DEMO=true */
export const DEMO_ENABLED = import.meta.env.VITE_ENABLE_DEMO === "true"

export function isDemoActive(): boolean {
  if (!DEMO_ENABLED) return false
  try {
    return localStorage.getItem(FLAG) === "1"
  } catch {
    return false
  }
}

export function enterDemo() {
  try {
    localStorage.setItem(FLAG, "1")
  } catch {
    // penyimpanan lokal tidak tersedia
  }
  window.location.assign("/")
}

export function exitDemo() {
  try {
    localStorage.removeItem(FLAG)
  } catch {
    // abaikan
  }
  window.location.assign("/login")
}