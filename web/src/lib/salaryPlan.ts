// 50-30-20 rule: needs / wants / savings split of a monthly salary.
export type SalaryPlan = { salary: number; needs: number; wants: number; savings: number; perDay: number }

export const PLAN_SPLIT = { needs: 50, wants: 30, savings: 20 } as const

/** Whole baht; savings takes the rounding remainder so the three parts always add up to the salary. */
export function planSalary(input: number): SalaryPlan {
  const salary = Number.isFinite(input) && input > 0 ? Math.round(input) : 0
  const needs = Math.round((salary * PLAN_SPLIT.needs) / 100)
  const wants = Math.round((salary * PLAN_SPLIT.wants) / 100)
  const savings = salary - needs - wants
  return { salary, needs, wants, savings, perDay: Math.round((needs + wants) / 30) }
}
