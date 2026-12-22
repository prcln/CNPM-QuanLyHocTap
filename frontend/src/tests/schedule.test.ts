import { describe, expect, it } from 'vitest'
import { findNextSessions, type ClassSession } from '@/lib/dashboard'
import {
  formatWeeks,
  parseSessionDrafts,
  parseWeeks,
  sessionsOn,
  todayInVietnam,
  toSessionDrafts,
  weekOf,
  type ScheduleSession,
} from '@/lib/schedule'
import { adaptClassDto } from '@/lib/adapters/classAdapter'
import { adaptViewModelToCoursePayload } from '@/lib/adapters/courseAdapter'

const semester = { hocKy: '20261', ngayBatDau: '2026-09-07', soTuan: 20 }

const session = (over: Partial<ScheduleSession>): ScheduleSession => ({
  malichhoc: 1, malh: 1, ngayTrongTuan: 2, tietBatDau: 1, tietKetThuc: 3, gioBatDau: '06:45', gioKetThuc: '09:10',
  diaDiem: 'D3', phongHoc: 'D3-201', tuanHoc: [], malop: '145678', mahp: 'IT3040', tenHocPhan: 'KTPM',
  loai: 'LT', hocKy: '20261', ...over,
})

describe('schedule', () => {
  it('đổi ngày sang giờ Việt Nam và tính tuần học', () => {
    expect(todayInVietnam(new Date('2026-12-07T18:00:00Z'))).toBe('2026-12-08')
    expect(weekOf(semester, '2026-09-07')).toBe(1)
    expect(weekOf(semester, '2026-09-14')).toBe(2)
    expect(weekOf(semester, '2026-09-06')).toBeNull()
    expect(weekOf(semester, '2027-01-25')).toBeNull()
  })

  it('chỉ hiện buổi đúng thứ, đúng tuần', () => {
    const all = [session({}), session({ malichhoc: 2, tuanHoc: [2] })]
    expect(sessionsOn(all, [semester], '2026-09-07').map((s) => s.malichhoc)).toEqual([1])
    expect(sessionsOn(all, [semester], '2026-09-14').map((s) => s.malichhoc)).toEqual([1, 2])
    expect(sessionsOn(all, [semester], '2026-09-15')).toEqual([])
    expect(sessionsOn(all, [], '2026-09-07')).toEqual([])
  })

  it('đọc và viết danh sách tuần', () => {
    expect(formatWeeks([5, 1, 2, 3])).toBe('1-3, 5')
    expect(parseWeeks('1-3, 5')).toEqual([1, 2, 3, 5])
    expect(parseWeeks('')).toEqual([])
    expect(parseWeeks('8-2')).toBeNull()
    expect(parseWeeks('31')).toBeNull()
    expect(parseWeeks('abc')).toBeNull()
  })

  it('form lịch học: mở ra rồi lưu lại không làm đổi dữ liệu, báo lỗi đúng buổi', () => {
    const dto = { malh: 1, mahp: 'IT3040', malop: '900001', hocKy: '20261' }
    const course = adaptClassDto(dto, [session({ tuanHoc: [1, 2, 3, 5] }), session({ malh: 2 })])
    const drafts = toSessionDrafts(course.lichHoc!)
    expect(drafts).toHaveLength(1)
    expect(drafts[0].tuan).toBe('1-3, 5')
    expect(parseSessionDrafts(drafts)).toEqual(course.lichHoc)
    expect(parseSessionDrafts([drafts[0], { ...drafts[0], tietBatDau: 5, tietKetThuc: 4 }])).toMatch(/^Buổi 2: tiết/)
    expect(parseSessionDrafts([{ ...drafts[0], tuan: 'abc' }])).toMatch(/^Buổi 1: tuần/)
  })

  it('chỉ gửi lichHoc khi form có đưa vào', () => {
    expect(adaptViewModelToCoursePayload({ code: 'A' })).not.toHaveProperty('lichHoc')
    expect(adaptViewModelToCoursePayload({ code: 'A', lichHoc: [] })).toHaveProperty('lichHoc', [])
  })

  it('tổng quan bỏ qua buổi không học tuần này', () => {
    // Thứ Hai 14/09/2026 là tuần 2
    const item: ClassSession = { id: '1', code: 'A', name: 'A', day: 2, time: '06:45', room: 'D3', semester, weeks: [1] }
    expect(findNextSessions([item], new Date('2026-09-14T03:00:00Z')).sessions).toEqual([])
  })
})
