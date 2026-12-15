export type AccountRow = {
  id: string
  name: string
  sort_order: number
  is_archived: boolean
  balance: number
  opening_balance: number
}

export type CashflowRow = {
  id: string
  code: string
  label: string
  description: string | null
  color: string | null
}

export type CategoryRow = {
  id: string
  cashflow_id: string
  name: string
  target_amount: number | null
  sort_order: number
  is_archived: boolean
  start_date: string | null
  opening_value: number
}

export type TransactionRow = {
  id: string
  tx_date: string
  category_id: string | null
  description: string
  amount: number
  account_in_id: string | null
  account_out_id: string | null
  created_at: string
}

export type BudgetRow = {
  id: string
  category_id: string
  year: number
  month: number
  amount: number
}

export type ValuationRow = {
  id: string
  category_id: string
  val_date: string
  value: number
  created_at: string
}

export type StockRow = {
  id: string
  ticker: string
  price: number | null
  price_date: string | null
  price_updated_at: string | null
}

export type TradeRow = {
  id: string
  stock_id: string
  side: "buy" | "sell"
  trade_date: string
  lots: number
  price: number
  fee: number
  note: string
  created_at: string
}

export type DividendRow = {
  id: string
  stock_id: string
  pay_date: string
  lots: number
  per_share: number
  created_at: string
}

export type StockSettings = {
  rdn_account_id: string | null
  opening_capital: number
}

export const CASHFLOW_ORDER = [
  "income",
  "spending",
  "bills",
  "saving_invest",
  "financial_goals",
]