/**
 * Logic thuần cho trang Tổng Quan: lớp đang học, lịch hôm nay, nhóm deadline.
 */
import type { Assignment } from '@/types/student'
import { addDays, dayOfIso, runsOn, todayInVietnam, type Semester } from './schedule'

export interface EnrolledClass {
  classId: string
  code: string
  name: string
  credits: number
}

export interface ClassSession {
  id: string
  code: string
  name: string
  /** Theo ERD: 2 = Thứ Hai ... 7 = Thứ Bảy, 8 = Chủ Nhật */
  day: number
  time: string
  room: string
  /** Có học kỳ thì lọc theo tuần; không có (mock) thì coi là hằng tuần */
  semester?: Semester
  weeks?: number[]
}

// Giờ bắt đầu / kết thúc từng tiết, khớp bảng tiet_hoc trong backend/src/db/seed.ts
const PERIOD_START = ['06:45', '07:30', '08:25', '09:20', '10:15', '11:00', '12:30', '13:15', '14:10', '15:05', '16:00', '16:45']
const PERIOD_END = ['07:30', '08:15', '09:10', '10:05', '11:00', '11:45', '13:15', '14:00', '14:55', '15:50', '16:45', '17:30']

export const periodRange = (start: number, end: number): string => {
  const from = PERIOD_START[start - 1]
  const to = PERIOD_END[end - 1]
  return from && to ? `${from} - ${to}` : `Tiết ${start} - ${end}`
}

export const toVietnameseDay = (jsDay: number): number => (jsDay === 0 ? 8 : jsDay + 1)

export const dayLabel = (day: number): string => (day === 8 ? 'Chủ Nhật' : `Thứ ${day}`)

/** Lịch hôm nay; nếu hôm nay trống thì trả về ngày có lớp gần nhất trong tuần tới. */
export const findNextSessions = (sessions: ClassSession[], now: Date) => {
  const today = todayInVietnam(now)
  for (let offset = 0; offset < 7; offset++) {
    const date = addDays(today, offset)
    const day = dayOfIso(date)
    const onDay = sessions
      .filter((s) =>
        s.semester ? runsOn({ ngayTrongTuan: s.day, tuanHoc: s.weeks ?? [] }, s.semester, date) : s.day === day
      )
      .sort((a, b) => a.time.localeCompare(b.time))
    if (onDay.length > 0) return { isToday: offset === 0, day, sessions: onDay }
  }
  return { isToday: true, day: dayOfIso(today), sessions: [] as ClassSession[] }
}

/** Hạn chỉ có ngày (YYYY-MM-DD) được tính đến hết ngày đó theo giờ địa phương. */
export const parseDeadline = (value: string): Date =>
  new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T23:59:59` : value)

/** Quá hạn: mới trễ nhất lên đầu. Sắp tới: gần hạn nhất lên đầu. */
export const groupDeadlines = (assignments: Assignment[], now: Date) => {
  const time = (a: Assignment) => parseDeadline(a.dueDate).getTime()
  const open = assignments.filter((a) => a.status !== 'completed')
  return {
    overdue: open.filter((a) => time(a) < now.getTime()).sort((a, b) => time(b) - time(a)),
    upcoming: open.filter((a) => time(a) >= now.getTime()).sort((a, b) => time(a) - time(b)),
  }
}

export const countLetterGroups = (letters: string[]) => {
  const counts = { A: 0, B: 0, C: 0, D: 0, F: 0 }
  for (const letter of letters) {
    const key = letter.charAt(0) as keyof typeof counts
    if (key in counts) counts[key] += 1
  }
  return counts
}
