import { describe, expect, it } from 'vitest'
import { planSalary } from './salaryPlan'

describe('planSalary (50-30-20)', () => {
  it('splits a round salary exactly', () => {
    expect(planSalary(30000)).toEqual({ salary: 30000, needs: 15000, wants: 9000, savings: 6000, perDay: 800 })
  })
  it('parts always add up to the salary', () => {
    for (const s of [1, 7, 999, 12345, 18333, 25001]) {
      const p = planSalary(s)
      expect(p.needs + p.wants + p.savings).toBe(p.salary)
    }
  })
  it('rounds to whole baht and gives the remainder to savings', () => {
    expect(planSalary(12345)).toMatchObject({ needs: 6173, wants: 3704, savings: 2468 })
  })
  it('treats empty, negative and NaN as zero', () => {
    for (const bad of [0, -5, NaN, Infinity]) expect(planSalary(bad)).toEqual({ salary: 0, needs: 0, wants: 0, savings: 0, perDay: 0 })
  })
})
