import { buildSeed, type Db } from "@/demo/seed"

const DATA_KEY = "keuangan:demo:data"
const VERSION = 1

let db: Db | null = null

export function getDb(): Db {
  if (db) return db

  try {
    const raw = localStorage.getItem(DATA_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as { version: number; tables: Db }
      if (parsed.version === VERSION && parsed.tables) {
        db = parsed.tables
        return db
      }
    }
  } catch {
    // data rusak atau tidak terbaca: buat ulang dari awal
  }

  db = buildSeed()
  saveDb()
  return db
}

export function saveDb() {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify({ version: VERSION, tables: db }))
  } catch {
    // penyimpanan penuh atau tidak tersedia; data hanya berlaku selama sesi ini
  }
}

/** Menghapus data demo lalu memuat ulang; data contoh dibuat lagi dari awal. */
export function resetDemo() {
  try {
    localStorage.removeItem(DATA_KEY)
  } catch {
    // abaikan
  }
  window.location.reload()
}