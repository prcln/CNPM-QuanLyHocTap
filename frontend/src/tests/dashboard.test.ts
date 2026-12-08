import { describe, it, expect } from 'vitest'
import { countLetterGroups, findNextSessions, groupDeadlines, periodRange, type ClassSession } from '@/lib/dashboard'
import type { Assignment } from '@/types/student'

const now = new Date(2026, 11, 8, 10, 0) // Thứ Ba 08/12/2026

const session = (id: string, day: number, time: string): ClassSession => ({ id, day, time, code: id, name: id, room: 'D3' })

const assignment = (id: string, dueDate: string, status: Assignment['status'] = 'pending'): Assignment => ({
  id,
  courseId: '1',
  title: id,
  dueDate,
  priority: 'medium',
  status,
  createdAt: '2026-11-01',
})

describe('dashboard', () => {
  it('shows today classes in time order', () => {
    const result = findNextSessions([session('b', 3, '12:30'), session('a', 3, '06:45'), session('c', 4, '06:45')], now)
    expect(result.isToday).toBe(true)
    expect(result.sessions.map((s) => s.id)).toEqual(['a', 'b'])
  })

  it('falls forward to the next day with classes, wrapping past Sunday', () => {
    const result = findNextSessions([session('mon', 2, '06:45')], now)
    expect(result).toMatchObject({ isToday: false, day: 2 })
  })

  it('keeps a date-only deadline due today as upcoming and skips completed work', () => {
    const result = groupDeadlines(
      [assignment('old', '2026-11-16'), assignment('recent', '2026-12-07'), assignment('today', '2026-12-08'), assignment('done', '2026-12-01', 'completed')],
      now,
    )
    expect(result.overdue.map((a) => a.id)).toEqual(['recent', 'old'])
    expect(result.upcoming.map((a) => a.id)).toEqual(['today'])
  })

  it('maps periods to clock times and groups letter grades', () => {
    expect(periodRange(1, 3)).toBe('06:45 - 09:10')
    expect(countLetterGroups(['A+', 'A', 'B+', 'F'])).toEqual({ A: 2, B: 1, C: 0, D: 0, F: 1 })
  })
})
