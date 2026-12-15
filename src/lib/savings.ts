import { todayISO } from "@/lib/date"
import type { CategoryRow, TransactionRow, ValuationRow } from "@/types/db"

export type HistoryRow = {
  id: string
  date: string
  value: number
  expected: number
  gain: number
}

export type SeriesPoint = { date: string; t: number; value: number; capital: number }

export type PotStats = {
  configured: boolean
  startDate: string | null
  opening: number
  deposits: number
  withdrawals: number
  capital: number
  value: number
  gain: number
  gainPct: number | null
  lastValuationDate: string | null
  history: HistoryRow[]
  series: SeriesPoint[]
}

// Titik acuan waktu: tanggal + waktu pencatatan. Dipakai untuk menentukan urutan
// arus uang terhadap update nilai pada tanggal yang sama.
type Cursor = { date: string; at: string }

// Arus pada tanggal mulai dianggap sudah termasuk nilai awal.
const START_AT = "\uffff"

const toTime = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d).getTime()
}

/** Arus t terjadi setelah kursor c: tanggal lebih baru, atau tanggal sama tetapi dicatat lebih akhir. */
const isAfter = (t: TransactionRow, c: Cursor) =>
  t.tx_date > c.date || (t.tx_date === c.date && t.created_at > c.at)

/** Arus bersih (setoran − pencairan) yang terjadi setelah `after` dan tidak melewati `until`. */
function netFlow(flows: TransactionRow[], after: Cursor, until: Cursor | null) {
  let sum = 0
  for (const t of flows) {
    if (!isAfter(t, after)) continue
    if (until !== null && isAfter(t, until)) continue
    sum += t.account_in_id ? -t.amount : t.amount
  }
  return sum
}

/** Titik-titik grafik: nilai dan modal di akhir setiap tanggal yang ada kejadian, plus hari ini. */
function buildSeries(
  startDate: string,
  opening: number,
  own: TransactionRow[],
  vals: ValuationRow[]
): SeriesPoint[] {
  let value = opening
  let capital = opening
  const points: SeriesPoint[] = [{ date: startDate, t: toTime(startDate), value, capital }]

  type Ev = { date: string; at: string; flow?: number; value?: number }
  const events: Ev[] = [
    ...own.map((t) => ({
      date: t.tx_date,
      at: t.created_at,
      flow: t.account_in_id ? -t.amount : t.amount,
    })),
    ...vals.map((v) => ({ date: v.val_date, at: v.created_at, value: v.value })),
  ].sort((a, b) => a.date.localeCompare(b.date) || a.at.localeCompare(b.at))

  for (let i = 0; i < events.length; i++) {
    const e = events[i]
    if (e.flow !== undefined) {
      value += e.flow
      capital += e.flow
    } else if (e.value !== undefined) {
      value = e.value
    }

    // satu titik per tanggal, diambil setelah semua kejadian hari itu diproses
    const next = events[i + 1]
    if (!next || next.date !== e.date) {
      if (e.date === startDate) points[0] = { ...points[0], value }
      else points.push({ date: e.date, t: toTime(e.date), value, capital })
    }
  }

  const today = todayISO()
  const last = points[points.length - 1]
  if (today > last.date) points.push({ date: today, t: toTime(today), value, capital })

  return points
}

export function computePot(
  category: CategoryRow,
  flows: TransactionRow[],
  valuations: ValuationRow[]
): PotStats {
  const startDate = category.start_date

  if (!startDate) {
    return {
      configured: false,
      startDate: null,
      opening: 0,
      deposits: 0,
      withdrawals: 0,
      capital: 0,
      value: 0,
      gain: 0,
      gainPct: null,
      lastValuationDate: null,
      history: [],
      series: [],
    }
  }

  // hanya arus setelah tanggal mulai yang dihitung
  const own = flows.filter((t) => t.category_id === category.id && t.tx_date > startDate)
  const vals = valuations
    .filter((v) => v.category_id === category.id && v.val_date >= startDate)
    .sort((a, b) => a.val_date.localeCompare(b.val_date) || a.created_at.localeCompare(b.created_at))

  let prev: Cursor = { date: startDate, at: START_AT }
  let prevValue = category.opening_value
  const history: HistoryRow[] = []

  for (const v of vals) {
    const cur: Cursor = { date: v.val_date, at: v.created_at }
    const expected = prevValue + netFlow(own, prev, cur)
    history.push({ id: v.id, date: v.val_date, value: v.value, expected, gain: v.value - expected })
    prev = cur
    prevValue = v.value
  }

  const value = prevValue + netFlow(own, prev, null)

  let deposits = 0
  let withdrawals = 0
  for (const t of own) {
    if (t.account_in_id) withdrawals += t.amount
    else deposits += t.amount
  }

  const capital = category.opening_value + deposits - withdrawals
  const gain = value - capital

  return {
    configured: true,
    startDate,
    opening: category.opening_value,
    deposits,
    withdrawals,
    capital,
    value,
    gain,
    gainPct: capital > 0 ? (gain / capital) * 100 : null,
    lastValuationDate: vals.length > 0 ? vals[vals.length - 1].val_date : null,
    history,
    series: buildSeries(startDate, category.opening_value, own, vals),
  }
}