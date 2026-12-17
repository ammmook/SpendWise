import { baht, monthLabel } from './format'
import { planSalary } from './salaryPlan'
import type { AccountFull, MonthSummary, Profile, RecurringRule } from './types'

/** Hard cap on the summary sent with each chat request (the server enforces the same limit). */
export const CONTEXT_MAX = 4000
const TOP_CATEGORIES = 5
const TITLE_MAX = 40

export interface ChatContextInput {
  today: string // YYYY-MM-DD
  profile: Profile
  summaries: MonthSummary[] // newest first
  accounts: AccountFull[]
  rules: RecurringRule[]
}

/** One line, no control characters, shortened: user-typed titles must not be able to start a new "instruction". */
const clean = (s: string) => {
  const one = s.replace(/\s+/g, ' ').trim()
  return one.length > TITLE_MAX ? one.slice(0, TITLE_MAX) + '…' : one
}

function monthBlock(s: MonthSummary): string {
  if (s.empty) return `- ${monthLabel(s.month)}: ยังไม่มีรายการ`
  const top = s.byCategory.slice(0, TOP_CATEGORIES).map((c) => `${clean(c.category.name)} ${baht(c.total)} (${c.percent}%)`).join(', ')
  return [
    `- ${monthLabel(s.month)}: รายรับ ${baht(s.income)}, รายจ่าย ${baht(s.expense)}, คงเหลือ ${baht(s.balance)}, เงินออม ${baht(s.savings)}, ใช้เฉลี่ยวันละ ${baht(s.avgPerDay)}`,
    top && `  หมวดที่ใช้มากสุด: ${top}`,
  ].filter(Boolean).join('\n')
}

/** Plain-Thai snapshot of the signed-in user's money. All numbers are computed here so the AI never has to do arithmetic. */
export function buildChatContext({ today, profile, summaries, accounts, rules }: ChatContextInput): string {
  const name = clean(profile.displayName ?? '')
  const lines: string[] = [`วันนี้ ${today}`, name ? `ชื่อที่เจ้าของบัญชีอยากให้เรียก: ${name}` : 'เจ้าของบัญชียังไม่ได้ตั้งชื่อที่ให้เรียก', '', 'แผนการเงิน']
  if (profile.salary) {
    const p = planSalary(profile.salary)
    lines.push(`- เงินเดือน ${baht(p.salary)} · สูตร 50/30/20: จำเป็น ${baht(p.needs)}, อยากได้ ${baht(p.wants)}, ออม ${baht(p.savings)}`)
  } else lines.push('- ยังไม่ได้ตั้งเงินเดือน')
  lines.push(profile.monthlyBudget ? `- งบรายเดือน ${baht(profile.monthlyBudget)}` : '- ยังไม่ได้ตั้งงบรายเดือน')

  lines.push('', 'สรุปรายเดือน (ใหม่ → เก่า)', ...summaries.map(monthBlock))

  lines.push('', 'บัญชี')
  if (accounts.length) {
    lines.push(...accounts.map((a) => `- ${clean(a.name)} ${baht(a.balance)}`), `- รวม ${baht(accounts.reduce((t, a) => t + a.balance, 0))}`)
  } else lines.push('- ยังไม่มีบัญชี')

  lines.push('', 'รายการประจำ')
  const active = rules.filter((r) => r.active)
  if (active.length) lines.push(...active.map((r) => `- ${r.kind === 'income' ? 'รับ' : 'จ่าย'} ${clean(r.title)} ${baht(r.amount)} ทุกวันที่ ${r.day}`))
  else lines.push('- ไม่มีรายการประจำ')

  const text = lines.join('\n')
  return text.length > CONTEXT_MAX ? text.slice(0, CONTEXT_MAX - 1) + '…' : text
}
