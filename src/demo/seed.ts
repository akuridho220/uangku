/* eslint-disable @typescript-eslint/no-explicit-any */
import { computePot } from "@/lib/savings"
import { DEMO_USER_ID } from "@/demo/mode"
import type { CategoryRow, TransactionRow, ValuationRow } from "@/types/db"

export type Row = Record<string, any>
export type Db = Record<string, Row[]>

// Pembangkit angka acak yang hasilnya selalu sama untuk seed yang sama
function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const pad = (n: number) => String(n).padStart(2, "0")
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

const TUNAI = "Dompet Tunai"
const BANK = "Bank Contoh"
const EWALLET = "E-Wallet"
const RDN = "RDN Saham"

export function buildSeed(): Db {
  const rand = mulberry32(2026)
  const pick = <T>(arr: T[]): T => arr[Math.floor(rand() * arr.length)]
  const between = (min: number, max: number, step = 1000) =>
    Math.round((min + rand() * (max - min)) / step) * step
  const chance = (p: number) => rand() < p
  const uid = () => crypto.randomUUID()

  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const todayIso = iso(today)
  const daysAgo = (n: number) =>
    iso(new Date(today.getFullYear(), today.getMonth(), today.getDate() - n))
  const addDays = (isoDate: string, n: number) => {
    const [y, m, d] = isoDate.split("-").map(Number)
    return iso(new Date(y, m - 1, d + n))
  }

  const base = Date.now() - 86_400_000
  let seq = 0
  const stamp = () => new Date(base + seq++ * 1000).toISOString()

  // ---- Cashflow ----
  const cashflowDefs: [string, string, string, string][] = [
    ["income", "Income", "Sumber pemasukan yang diterima dalam periode tertentu, seperti gaji, bonus, atau pendapatan lainnya.", "#16a34a"],
    ["spending", "Spending", "Pengeluaran untuk kebutuhan sehari-hari maupun gaya hidup.", "#dc2626"],
    ["bills", "Bills", "Tagihan wajib yang dibayar secara berkala.", "#ea580c"],
    ["saving_invest", "Saving/Invest", "Dana yang disisihkan untuk tabungan atau investasi.", "#2563eb"],
    ["financial_goals", "Financial Goals", "Target keuangan yang ingin dicapai, seperti liburan atau membeli gadget.", "#7c3aed"],
  ]
  const cashflows: Row[] = cashflowDefs.map(([code, label, description, color]) => ({
    id: uid(),
    user_id: DEMO_USER_ID,
    code,
    label,
    description,
    color,
  }))
  const cfId: Record<string, string> = Object.fromEntries(cashflows.map((c) => [c.code, c.id]))

  // ---- Kategori ----
  const categoryDefs: Record<string, string[]> = {
    income: ["Gaji", "Bonus", "Pendapatan Sampingan", "Hadiah", "Lain-lain"],
    bills: ["Sewa / Cicilan Hunian", "Listrik", "Air", "Internet", "Pulsa & Paket Data", "Asuransi", "Cicilan", "Biaya Admin"],
    spending: ["Makanan & Minuman", "Transportasi", "Belanja Harian", "Kebutuhan Rumah", "Kesehatan", "Hiburan", "Pendidikan", "Keluarga", "Olahraga", "Donasi", "Lain-lain"],
    saving_invest: ["Dana Darurat", "Tabungan", "Reksa Dana", "Emas"],
    financial_goals: ["Liburan", "Gadget"],
  }
  // tanggal mulai tabungan: hari terakhir bulan sebelum data transaksi dimulai
  const potStart = iso(new Date(today.getFullYear(), today.getMonth() - 3, 0))
  const potOpening: Record<string, number> = {
    "Dana Darurat": 12_000_000,
    Tabungan: 5_000_000,
    "Reksa Dana": 8_000_000,
    Emas: 3_000_000,
    Liburan: 2_000_000,
    Gadget: 1_500_000,
  }
  const goalTargets: Record<string, number> = { Liburan: 12_000_000, Gadget: 15_000_000 }

  const categories: Row[] = []
  for (const [code, names] of Object.entries(categoryDefs)) {
    names.forEach((name, i) => {
      const isPot = name in potOpening
      categories.push({
        id: uid(),
        user_id: DEMO_USER_ID,
        cashflow_id: cfId[code],
        name,
        target_amount: goalTargets[name] ?? null,
        sort_order: i + 1,
        is_archived: false,
        start_date: isPot ? potStart : null,
        opening_value: isPot ? potOpening[name] : 0,
      })
    })
  }
  const catId: Record<string, string> = Object.fromEntries(categories.map((c) => [c.name, c.id]))

  // ---- Account ----
  const accountDefs: [string, number][] = [
    [TUNAI, 500_000],
    [BANK, 20_000_000],
    [EWALLET, 300_000],
    [RDN, 0],
  ]
  const accounts: Row[] = accountDefs.map(([name, opening], i) => ({
    id: uid(),
    user_id: DEMO_USER_ID,
    name,
    opening_balance: opening,
    sort_order: i + 1,
    is_archived: false,
  }))
  const acc: Record<string, string> = Object.fromEntries(accounts.map((a) => [a.name, a.id]))

  // ---- Transaksi ----
  const txs: Row[] = []
  function tx(
    date: string,
    category: string | null,
    description: string,
    amount: number,
    to: string | null,
    from: string | null
  ) {
    if (date > todayIso) return
    txs.push({
      id: uid(),
      user_id: DEMO_USER_ID,
      tx_date: date,
      category_id: category ? catId[category] : null,
      description,
      amount,
      account_in_id: to ? acc[to] : null,
      account_out_id: from ? acc[from] : null,
      created_at: stamp(),
    })
  }

  for (let m = 3; m >= 0; m--) {
    const first = new Date(today.getFullYear(), today.getMonth() - m, 1)
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
    const d = (day: number) => iso(new Date(first.getFullYear(), first.getMonth(), Math.min(day, last)))

    // pemasukan
    tx(d(25), "Gaji", "Gaji bulanan", 10_000_000, BANK, null)
    if (m === 3 || m === 1) {
      tx(d(14), "Pendapatan Sampingan", "Proyek freelance", between(750_000, 1_500_000, 50_000), EWALLET, null)
    }

    // tagihan
    tx(d(1), "Sewa / Cicilan Hunian", "Sewa bulanan", 1_500_000, null, BANK)
    tx(d(2), "Internet", "Internet rumah", 350_000, null, BANK)
    tx(d(5), "Pulsa & Paket Data", "Paket data", 100_000, null, EWALLET)
    tx(d(10), "Listrik", "Token listrik", between(320_000, 420_000, 5_000), null, BANK)

    // isi dompet (transfer antar account)
    tx(d(3), null, "Tarik tunai", 1_500_000, TUNAI, BANK)
    tx(d(27), null, "Isi saldo e-wallet", 1_500_000, EWALLET, BANK)

    // setoran tabungan dan goals
    const deposits: [string, number][] = [
      ["Dana Darurat", 1_000_000],
      ["Tabungan", 500_000],
      ["Reksa Dana", 1_500_000],
      ["Emas", 500_000],
      ["Liburan", 750_000],
      ["Gadget", 500_000],
    ]
    for (const [name, amount] of deposits) tx(d(26), name, "Setoran bulanan", amount, null, BANK)
    if (m === 1) tx(d(15), "Tabungan", "Pencairan sebagian", 500_000, BANK, null)

    // pengeluaran harian
    for (let day = 1; day <= last; day++) {
      const date = d(day)
      const meals = chance(0.35) ? 2 : 1
      for (let i = 0; i < meals; i++) {
        tx(
          date,
          "Makanan & Minuman",
          pick(["Makan siang", "Kopi", "Makan malam", "Sarapan", "Jajan"]),
          between(15_000, 85_000, 500),
          null,
          pick([TUNAI, TUNAI, EWALLET])
        )
      }
      if (chance(0.4)) {
        tx(date, "Transportasi", pick(["Ojek online", "Bensin", "Parkir", "Tiket kereta"]), between(12_000, 60_000, 500), null, pick([EWALLET, TUNAI]))
      }
      if (day % 7 === 0) {
        tx(date, "Belanja Harian", "Belanja mingguan", between(150_000, 350_000, 5_000), null, pick([BANK, EWALLET]))
      }
    }

    // pengeluaran lain
    tx(d(8), "Hiburan", "Langganan streaming", 54_000, null, EWALLET)
    if (chance(0.7)) tx(d(between(12, 22, 1)), "Hiburan", "Nonton bioskop", between(60_000, 150_000, 5_000), null, EWALLET)
    if (chance(0.5)) tx(d(between(5, 24, 1)), "Kesehatan", "Obat dan vitamin", between(80_000, 250_000, 5_000), null, TUNAI)
    tx(d(between(6, 20, 1)), "Kebutuhan Rumah", "Perlengkapan rumah", between(100_000, 300_000, 5_000), null, BANK)
    tx(d(between(10, 24, 1)), "Keluarga", "Kiriman keluarga", between(200_000, 500_000, 10_000), null, BANK)
    tx(d(18), "Olahraga", "Iuran gym", 120_000, null, EWALLET)
    if (chance(0.5)) tx(d(between(1, 28, 1)), "Donasi", "Donasi", 50_000, null, EWALLET)
  }

  // deposit modal ke RDN Saham
  tx(daysAgo(85), null, "Deposit ke RDN", 3_000_000, RDN, BANK)
  tx(daysAgo(45), null, "Deposit ke RDN", 3_000_000, RDN, BANK)

  // ---- Budget (bulan ini dan dua bulan sebelumnya) ----
  const budgetDefs: [string, number][] = [
    ["Gaji", 10_000_000],
    ["Pendapatan Sampingan", 1_000_000],
    ["Sewa / Cicilan Hunian", 1_500_000],
    ["Listrik", 400_000],
    ["Internet", 350_000],
    ["Pulsa & Paket Data", 100_000],
    ["Makanan & Minuman", 1_300_000],
    ["Transportasi", 600_000],
    ["Belanja Harian", 1_200_000],
    ["Hiburan", 250_000],
    ["Kesehatan", 300_000],
    ["Kebutuhan Rumah", 400_000],
    ["Keluarga", 500_000],
    ["Dana Darurat", 1_000_000],
    ["Tabungan", 500_000],
    ["Reksa Dana", 1_500_000],
    ["Emas", 500_000],
    ["Liburan", 750_000],
    ["Gadget", 500_000],
  ]
  const budgets: Row[] = []
  for (let m = 2; m >= 0; m--) {
    const first = new Date(today.getFullYear(), today.getMonth() - m, 1)
    for (const [name, amount] of budgetDefs) {
      budgets.push({
        id: uid(),
        user_id: DEMO_USER_ID,
        category_id: catId[name],
        year: first.getFullYear(),
        month: first.getMonth() + 1,
        amount,
      })
    }
  }

  // ---- Update nilai tabungan (dihitung dari arus uangnya agar hasilnya wajar) ----
  const growth: Record<string, number> = {
    "Dana Darurat": 0.0035,
    Tabungan: 0.002,
    "Reksa Dana": 0.005,
    Emas: 0.012,
    Liburan: 0.003,
    Gadget: 0.003,
  }
  const valuations: Row[] = []
  for (const cat of categories.filter((c) => c.start_date)) {
    const mine: Row[] = []
    let last = potStart
    for (const date of [addDays(potStart, 31), addDays(potStart, 62), daysAgo(1)]) {
      if (date <= last || date > todayIso) continue
      const flows = txs.filter((t) => t.category_id === cat.id && t.tx_date <= date)
      const expected = computePot(
        cat as CategoryRow,
        flows as TransactionRow[],
        mine as ValuationRow[]
      ).value
      const row = {
        id: uid(),
        user_id: DEMO_USER_ID,
        category_id: cat.id,
        val_date: date,
        value: Math.round(expected * (1 + (growth[cat.name] ?? 0.003))),
        created_at: stamp(),
      }
      mine.push(row)
      valuations.push(row)
      last = date
    }
  }

  // ---- Saham ----
  const stockDefs: [string, number][] = [
    ["BBCA", 9_250],
    ["BBRI", 4_050],
    ["TLKM", 3_350],
    ["ASII", 4_900],
  ]
  const stocks: Row[] = stockDefs.map(([ticker, price]) => ({
    id: uid(),
    user_id: DEMO_USER_ID,
    ticker,
    price,
    price_date: todayIso,
    price_updated_at: new Date(Date.now() - 10 * 60_000).toISOString(),
  }))
  const stockId: Record<string, string> = Object.fromEntries(stocks.map((s) => [s.ticker, s.id]))

  const trades: Row[] = []
  function trade(
    ticker: string,
    side: "buy" | "sell",
    daysBack: number,
    lots: number,
    price: number,
    note = ""
  ) {
    const gross = lots * 100 * price
    trades.push({
      id: uid(),
      user_id: DEMO_USER_ID,
      stock_id: stockId[ticker],
      side,
      trade_date: daysAgo(daysBack),
      lots,
      price,
      fee: Math.round(gross * (side === "buy" ? 0.0015 : 0.0025)),
      note,
      created_at: stamp(),
    })
  }
  trade("TLKM", "buy", 75, 8, 3_200)
  trade("BBCA", "buy", 80, 5, 9_000)
  trade("BBRI", "buy", 60, 10, 4_100)
  trade("BBCA", "buy", 40, 3, 9_100)
  trade("ASII", "buy", 30, 4, 5_000)
  trade("TLKM", "sell", 25, 8, 3_350, "Take Profit")

  const dividends: Row[] = [
    { id: uid(), user_id: DEMO_USER_ID, stock_id: stockId.BBCA, pay_date: daysAgo(20), lots: 8, per_share: 150, created_at: stamp() },
    { id: uid(), user_id: DEMO_USER_ID, stock_id: stockId.BBRI, pay_date: daysAgo(15), lots: 10, per_share: 100, created_at: stamp() },
  ]

  return {
    cashflows,
    accounts,
    categories,
    transactions: txs,
    budgets,
    valuations,
    stocks,
    stock_trades: trades,
    stock_dividends: dividends,
    stock_settings: [
      { user_id: DEMO_USER_ID, rdn_account_id: acc[RDN], opening_capital: 8_000_000 },
    ],
  }
}