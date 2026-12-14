export type Kind = 'expense' | 'income'
export interface Category { id: string; key: string; name: string; kind: Kind }
export type Tone = 'yellow' | 'mint' | 'pink' | 'sky' | 'violet' | 'orange'
export interface Account { id: string; name: string; tone: Tone }
export interface Tx {
  id: string; kind: Kind; amount: number; title: string; taxWithheld: number
  date: string // YYYY-MM-DD
  category: Category
  account: Account | null
}
export interface TxInput { categoryId: string; kind: Kind; amount: number; title: string; date: string; taxWithheld?: number; accountId?: string }
export interface Profile {
  id: string; displayName: string; email: string
  monthlyBudget: number | null; salary: number | null; dailyReminder: boolean
  stats?: { transactionsThisMonth: number; daysRecorded: number }
}
export interface CategoryTotal { category: Category; total: number; percent: number }
export interface MonthSummary {
  month: string; empty: boolean
  income: number; expense: number; balance: number; savings: number; taxWithheld: number
  spentPercent: number; avgPerDay: number; daysElapsed: number; budget: number | null
  byCategory: CategoryTotal[]
  daily: { date: string; expense: number; income: number }[]
}
export interface DayView {
  date: string; spent: number; income: number; foodAvgPerDay: number; monthBalance: number
  week: { date: string; hasItems: boolean; isToday: boolean }[]
  items: Tx[]
}
export interface TxQuery { month: string; kind?: Kind | ''; category?: string; q?: string }
export interface ProfilePatch { displayName?: string; monthlyBudget?: number | null; salary?: number; dailyReminder?: boolean }

export interface Api {
  categories(): Promise<Category[]>
  day(date: string): Promise<DayView>
  summary(month: string): Promise<MonthSummary>
  transactions(q: TxQuery): Promise<Tx[]>
  createTx(i: TxInput): Promise<Tx>
  updateTx(id: string, i: TxInput): Promise<Tx>
  deleteTx(id: string): Promise<void>
  accounts(): Promise<Account[]>
  createAccount(i: { name: string; tone?: Tone }): Promise<Account>
  updateAccount(id: string, p: { name?: string; tone?: Tone }): Promise<Account>
  deleteAccount(id: string): Promise<void>
  me(): Promise<Profile>
  updateMe(p: ProfilePatch): Promise<Profile>
  exportMonth(month: string): Promise<{ blob: Blob; filename: string }>
}
