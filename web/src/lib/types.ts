export type Kind = 'expense' | 'income'
/** `key` says which default it is (savings and food are counted by it); `icon` is the picture to show, an id in categoryArt. */
export interface Category { id: string; key: string; name: string; kind: Kind; icon: string }
/** A category as /categories returns it: `custom` = the user's own (can be deleted), `edited` = a changed default (can be reset). */
export interface CategoryFull extends Category { custom: boolean; edited: boolean }
export interface CategoryDraft { name: string; kind: Kind; icon: string }
export type Tone = 'yellow' | 'mint' | 'pink' | 'sky' | 'violet' | 'orange'
export interface Account { id: string; name: string; tone: Tone }
/** An account as /accounts returns it: with its opening balance and live balance. */
export interface AccountFull extends Account { openingBalance: number; balance: number }
export interface Transfer { id: string; from: string; to: string; amount: number; date: string; note: string }
export interface RecurringRule {
  id: string; kind: Kind; amount: number; title: string
  categoryId: string; accountId: string // '' = no account
  day: number // day of month, 1-31 (a short month uses its last day)
  active: boolean
  nextDue: string // YYYY-MM-DD
}
export type RuleDraft = Omit<RecurringRule, 'id' | 'nextDue'>
export interface Tx {
  id: string; kind: Kind; amount: number; title: string
  date: string // YYYY-MM-DD
  category: Category
  account: Account | null
}
export interface TxInput { categoryId: string; kind: Kind; amount: number; title: string; date: string; accountId?: string }
export interface Profile {
  id: string; displayName: string; email: string
  monthlyBudget: number | null; salary: number | null
  stats?: { transactionsThisMonth: number; daysRecorded: number }
}
export interface CategoryTotal { category: Category; total: number; percent: number }
export interface MonthSummary {
  month: string; empty: boolean
  income: number; expense: number; balance: number; savings: number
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
export interface ProfilePatch { displayName?: string; monthlyBudget?: number | null; salary?: number }

export interface ChatMessage { role: 'user' | 'assistant'; content: string }

export interface Api {
  categories(): Promise<CategoryFull[]>
  createCategory(d: CategoryDraft): Promise<CategoryFull>
  updateCategory(id: string, p: { name?: string; icon?: string }): Promise<CategoryFull>
  resetCategory(id: string): Promise<CategoryFull>
  /** Rejects with a 409 ApiError when the category still has entries and there is no moveTo. */
  deleteCategory(id: string, moveTo?: string): Promise<void>
  day(date: string): Promise<DayView>
  summary(month: string): Promise<MonthSummary>
  transactions(q: TxQuery): Promise<Tx[]>
  createTx(i: TxInput): Promise<Tx>
  updateTx(id: string, i: TxInput): Promise<Tx>
  deleteTx(id: string): Promise<void>
  accounts(): Promise<AccountFull[]>
  createAccount(i: { name: string; tone?: Tone; openingBalance?: number }): Promise<AccountFull>
  updateAccount(id: string, p: { name?: string; tone?: Tone; openingBalance?: number }): Promise<AccountFull>
  deleteAccount(id: string): Promise<void>
  transfers(): Promise<Transfer[]>
  createTransfer(i: Omit<Transfer, 'id'>): Promise<Transfer>
  deleteTransfer(id: string): Promise<void>
  recurring(): Promise<RecurringRule[]>
  createRule(d: RuleDraft): Promise<RecurringRule>
  updateRule(id: string, d: RuleDraft): Promise<RecurringRule>
  deleteRule(id: string): Promise<void>
  me(): Promise<Profile>
  updateMe(p: ProfilePatch): Promise<Profile>
  exportMonth(month: string): Promise<{ blob: Blob; filename: string }>
  /** AI money chat; streams the reply through onChunk. Absent in demo mode (no backend to hold the AI key). Nothing is stored. */
  chat?(messages: ChatMessage[], context: string, onChunk: (text: string) => void, signal?: AbortSignal): Promise<void>
}
