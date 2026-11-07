/* eslint-disable @typescript-eslint/no-explicit-any */
import { getDb, saveDb } from "@/demo/db"
import { DEMO_EMAIL, DEMO_USER_ID, exitDemo } from "@/demo/mode"
import type { Db, Row } from "@/demo/seed"

type DbError = { message: string; code?: string }
type Result = { data: any; error: DbError | null }

const OK: Result = { data: null, error: null }

// Batasan unik yang dipakai aplikasi (cerminan skema asli)
const UNIQUE: Record<string, string[][]> = {
  cashflows: [["code"]],
  accounts: [["name"]],
  categories: [["cashflow_id", "name"]],
  budgets: [["category_id", "year", "month"]],
  stocks: [["ticker"]],
  stock_settings: [["user_id"]],
}

const DEFAULTS: Record<string, Row> = {
  cashflows: { description: null, color: null },
  accounts: { opening_balance: 0, sort_order: 0, is_archived: false },
  categories: {
    target_amount: null,
    sort_order: 0,
    is_archived: false,
    start_date: null,
    opening_value: 0,
  },
  transactions: { description: "", category_id: null, account_in_id: null, account_out_id: null },
  budgets: { amount: 0 },
  stocks: { price: null, price_date: null, price_updated_at: null },
  stock_trades: { fee: 0, note: "" },
  stock_settings: { rdn_account_id: null, opening_capital: 0 },
}

const HAS_CREATED_AT = new Set(["transactions", "valuations", "stock_trades", "stock_dividends"])

function tableRows(table: string, db: Db): Row[] {
  if (table !== "account_balances") return (db[table] ??= [])

  // view saldo: saldo awal + uang masuk − uang keluar
  return db.accounts.map((a) => {
    let balance = a.opening_balance as number
    for (const t of db.transactions) {
      if (t.account_in_id === a.id) balance += t.amount
      if (t.account_out_id === a.id) balance -= t.amount
    }
    return {
      id: a.id,
      name: a.name,
      sort_order: a.sort_order,
      is_archived: a.is_archived,
      balance,
      opening_balance: a.opening_balance,
    }
  })
}

function uniqueError(table: string, others: Row[], incoming: Row[]): DbError | null {
  for (const cols of UNIQUE[table] ?? []) {
    const keyOf = (r: Row) => cols.map((c) => String(r[c])).join("|")
    const seen = new Set(others.map(keyOf))
    for (const row of incoming) {
      const k = keyOf(row)
      if (seen.has(k)) {
        return {
          message: `duplicate key value violates unique constraint (${cols.join(", ")})`,
          code: "23505",
        }
      }
      seen.add(k)
    }
  }
  return null
}

function compareValues(a: unknown, b: unknown): number {
  if (a === b) return 0
  if (a == null) return 1
  if (b == null) return -1
  return (a as any) < (b as any) ? -1 : 1
}

function project(row: Row, cols: string | null): Row {
  if (!cols || cols.trim() === "*") return { ...row }
  const out: Row = {}
  for (const c of cols.split(",").map((s) => s.trim()).filter(Boolean)) out[c] = row[c] ?? null
  return out
}

class QueryBuilder implements PromiseLike<Result> {
  private op: "select" | "insert" | "update" | "delete" | "upsert" | null = null
  private payload: Row | Row[] | null = null
  private filters: ((r: Row) => boolean)[] = []
  private orders: { col: string; asc: boolean }[] = []
  private span: [number, number] | null = null
  private returning: string | null = null
  private mode: "many" | "single" | "maybe" = "many"
  private conflict: string[] = ["id"]
  private table: string

  constructor(table: string) {
    this.table = table
  }

  // ---- jenis operasi ----
  select(cols = "*") {
    if (this.op === null) this.op = "select"
    this.returning = cols
    return this
  }
  insert(rows: Row | Row[]) {
    this.op = "insert"
    this.payload = rows
    return this
  }
  update(patch: Row) {
    this.op = "update"
    this.payload = patch
    return this
  }
  delete() {
    this.op = "delete"
    return this
  }
  upsert(rows: Row | Row[], opts?: { onConflict?: string }) {
    this.op = "upsert"
    this.payload = rows
    if (opts?.onConflict) this.conflict = opts.onConflict.split(",").map((s) => s.trim())
    return this
  }

  // ---- filter ----
  eq(col: string, val: unknown) {
    this.filters.push((r) => r[col] === val)
    return this
  }
  in(col: string, vals: unknown[]) {
    this.filters.push((r) => vals.includes(r[col]))
    return this
  }
  gte(col: string, val: any) {
    this.filters.push((r) => r[col] != null && r[col] >= val)
    return this
  }
  lt(col: string, val: any) {
    this.filters.push((r) => r[col] != null && r[col] < val)
    return this
  }
  lte(col: string, val: any) {
    this.filters.push((r) => r[col] != null && r[col] <= val)
    return this
  }
  is(col: string, val: null) {
    this.filters.push((r) => (r[col] ?? null) === val)
    return this
  }
  not(col: string, op: string, val: unknown) {
    if (op === "is") this.filters.push((r) => (r[col] ?? null) !== val)
    return this
  }
  or(expr: string) {
    const clauses = expr.split(",").map((c) => {
      const [col, op, ...rest] = c.split(".")
      return { col, op, val: rest.join(".") }
    })
    this.filters.push((r) => clauses.some((c) => c.op === "eq" && String(r[c.col]) === c.val))
    return this
  }

  // ---- urutan, rentang, hasil tunggal ----
  order(col: string, opts?: { ascending?: boolean }) {
    this.orders.push({ col, asc: opts?.ascending !== false })
    return this
  }
  range(from: number, to: number) {
    this.span = [from, to]
    return this
  }
  single() {
    this.mode = "single"
    return this
  }
  maybeSingle() {
    this.mode = "maybe"
    return this
  }

  then<A = Result, B = never>(
    onfulfilled?: ((value: Result) => A | PromiseLike<A>) | null,
    onrejected?: ((reason: any) => B | PromiseLike<B>) | null
  ): PromiseLike<A | B> {
    return Promise.resolve()
      .then(() => this.execute())
      .then(onfulfilled, onrejected)
  }

  // ---- eksekusi ----
  private matches(r: Row) {
    return this.filters.every((f) => f(r))
  }

  private finish(rows: Row[]): Result {
    const out = rows.map((r) => structuredClone(project(r, this.returning)))
    if (this.mode === "many") return { data: out, error: null }
    if (this.mode === "maybe") return { data: out[0] ?? null, error: null }
    if (out.length !== 1) {
      return {
        data: null,
        error: { message: "JSON object requested, multiple (or no) rows returned", code: "PGRST116" },
      }
    }
    return { data: out[0], error: null }
  }

  private withDefaults(row: Row): Row {
    const out: Row = { ...(DEFAULTS[this.table] ?? {}), ...row }
    if (out.id === undefined && this.table !== "stock_settings") out.id = crypto.randomUUID()
    if (out.user_id === undefined) out.user_id = DEMO_USER_ID
    if (HAS_CREATED_AT.has(this.table) && !out.created_at) out.created_at = new Date().toISOString()
    return out
  }

  private execute(): Result {
    const db = getDb()
    const rows = tableRows(this.table, db)
    const list = (p: Row | Row[] | null) => (Array.isArray(p) ? p : p ? [p] : [])

    switch (this.op ?? "select") {
      case "select": {
        let out = rows.filter((r) => this.matches(r))
        for (const o of [...this.orders].reverse()) {
          out = [...out].sort((a, b) => compareValues(a[o.col], b[o.col]) * (o.asc ? 1 : -1))
        }
        if (this.span) out = out.slice(this.span[0], this.span[1] + 1)
        return this.finish(out)
      }

      case "insert": {
        const incoming = list(this.payload).map((r) => this.withDefaults(r))
        const err = uniqueError(this.table, rows, incoming)
        if (err) return { data: null, error: err }
        rows.push(...incoming)
        saveDb()
        return this.returning ? this.finish(incoming) : OK
      }

      case "update": {
        const targets = rows.filter((r) => this.matches(r))
        const updated = targets.map((r) => ({ ...r, ...(this.payload as Row) }))
        const err = uniqueError(
          this.table,
          rows.filter((r) => !targets.includes(r)),
          updated
        )
        if (err) return { data: null, error: err }
        targets.forEach((r, i) => Object.assign(r, updated[i]))
        saveDb()
        return this.returning ? this.finish(targets) : OK
      }

      case "delete": {
        if (this.filters.length === 0) {
          return { data: null, error: { message: "DELETE requires a WHERE clause" } }
        }
        db[this.table] = rows.filter((r) => !this.matches(r))
        saveDb()
        return OK
      }

      case "upsert": {
        const result: Row[] = []
        for (const raw of list(this.payload)) {
          const row = this.withDefaults(raw)
          const existing = rows.find((e) => this.conflict.every((c) => e[c] === row[c]))
          if (existing) {
            const { id: _id, created_at: _c, ...rest } = row
            Object.assign(existing, rest)
            result.push(existing)
          } else {
            const err = uniqueError(this.table, rows, [row])
            if (err) return { data: null, error: err }
            rows.push(row)
            result.push(row)
          }
        }
        saveDb()
        return this.returning ? this.finish(result) : OK
      }
    }
  }
}

export function createDemoClient() {
  const session = {
    access_token: "demo-token",
    token_type: "bearer",
    user: { id: DEMO_USER_ID, email: DEMO_EMAIL },
  }

  return {
    from: (table: string) => new QueryBuilder(table),
    auth: {
      getSession: async () => ({ data: { session }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signInWithPassword: async () => ({
        data: { user: null, session: null },
        error: { message: "Tidak tersedia di mode demo." },
      }),
      signOut: async () => {
        exitDemo()
        return { error: null }
      },
    },
  }
}