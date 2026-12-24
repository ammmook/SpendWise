// Date rules for recurring entries (kept free of React so the demo backend can share them).
import { addMonths, daysInMonth } from './format'

export const MAX_CATCH_UP = 12
const pad = (n: number) => String(n).padStart(2, '0')
/** The date a rule falls on in month `m` (YYYY-MM). */
export const dueIn = (day: number, m: string) => `${m}-${pad(Math.min(day, daysInMonth(m)))}`

/** The next date (today included) this rule falls on. A day the month doesn't have (29-31) lands on the month's last day. */
export function nextDue(day: number, today: string): string {
  const here = dueIn(day, today.slice(0, 7))
  return here >= today ? here : dueIn(day, addMonths(today.slice(0, 7), 1))
}

/** Dates from `next` up to and including today (latest MaxCatchUp only) and the next_due to store afterwards. */
export function dueDates(day: number, next: string, today: string): { dates: string[]; next: string } {
  const dates: string[] = []
  while (next <= today) { dates.push(next); next = dueIn(day, addMonths(next.slice(0, 7), 1)) }
  return { dates: dates.slice(-MAX_CATCH_UP), next }
}
