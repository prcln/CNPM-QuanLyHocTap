import { describe, it, expect, vi, afterEach } from 'vitest'
import {
  evaluateDeadlineState,
  formatDeadlineInTimezone,
  getDeadlineBadgeInfo,
  parseDeadlineInput,
  toDatetimeLocalInTimezone,
} from '../lib/deadline.utils'
import { apiClient } from '../api/client'
import { studentApi } from '../api/studentApi'
import { mockDb } from '../api/mockDb'

afterEach(() => {
  vi.restoreAllMocks()
  apiClient.setMode('mock')
  mockDb.resetAll()
})

describe('FR-08: Quy ước Deadline & Timezone nhất quán', () => {
  it('hiển thị và chuyển đổi cùng một hạn nộp nhất quán giữa nhiều múi giờ', () => {
    const utcInstant = parseDeadlineInput('2026-12-20T23:00', 'Asia/Ho_Chi_Minh')
    expect(utcInstant?.toISOString()).toBe('2026-12-20T16:00:00.000Z')

    // Cùng thời điểm đó chiếu sang Việt Nam, Tokyo và UTC
    expect(formatDeadlineInTimezone(utcInstant!, 'Asia/Ho_Chi_Minh')).toBe('20/12/2026 23:00')
    expect(formatDeadlineInTimezone(utcInstant!, 'Asia/Tokyo')).toBe('21/12/2026 01:00')
    expect(formatDeadlineInTimezone(utcInstant!, 'UTC')).toBe('20/12/2026 16:00')

    // Đưa vào ô datetime-local khớp đúng múi giờ đã chọn
    expect(toDatetimeLocalInTimezone(utcInstant!, 'Asia/Tokyo')).toBe('2026-12-21T01:00')
  })

  it('xử lý bài quá hạn cho pending / in_progress nhưng không báo quá hạn khi đã completed', () => {
    const due = '2026-12-10T00:00:00.000Z'
    const after = Date.parse('2026-12-12T00:00:00.000Z')

    const inProgress = evaluateDeadlineState(due, 'in_progress', after)
    expect(inProgress.isOverdue).toBe(true)
    expect(getDeadlineBadgeInfo(due, 'in_progress', after).isOverdue).toBe(true)

    const completed = evaluateDeadlineState(due, 'completed', after)
    expect(completed.isOverdue).toBe(false)
    expect(getDeadlineBadgeInfo(due, 'completed', after).label).toBe('Đã hoàn thành')
  })
})

describe('Backend Mode: Báo lỗi rõ ràng, không fallback im lặng về mock', () => {
  it('ném lỗi kết nối rõ ràng khi máy chủ không phản hồi thay vì trả dữ liệu mock', async () => {
    apiClient.setMode('backend')
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(studentApi.assignments.getAll()).rejects.toThrow(/Không thể kết nối đến máy chủ Backend/)
  })

  it('từ chối mã bài tập / mã lớp không hợp lệ thay vì tự ý rơi về ID = 1', async () => {
    apiClient.setMode('backend')
    await expect(studentApi.assignments.getGroups('invalid-id')).rejects.toThrow(/Mã bài tập không hợp lệ/)
    await expect(
      studentApi.assignments.create({
        classId: 'not-a-number',
        title: 'Bài tập lỗi',
        dueDate: '2026-12-20T23:59:00.000Z',
        priority: 'medium',
        status: 'pending',
      }),
    ).rejects.toThrow(/Mã lớp không hợp lệ/)
  })
})

describe('FR-09 & Nhóm (MockDb parity): Chống trùng nhắc việc, tắt nhắc & quy tắc nhóm', () => {
  it('không sinh trùng thông báo, cho phép đánh dấu đã đọc và dừng gửi khi tắt nhắc việc', () => {
    mockDb.resetAll()
    const now = Date.now()
    mockDb.createAssignment({
      classId: mockDb.getCourses()[0].id,
      title: 'Bài quá hạn thử nghiệm',
      dueDate: new Date(now - 5 * 3600000).toISOString(),
      priority: 'high',
      status: 'in_progress',
    })

    const sweep1 = mockDb.getNotifications(false, now)
    const sweep2 = mockDb.getNotifications(false, now)
    expect(sweep1.items.length).toBeGreaterThan(0)
    expect(sweep2.items.length).toBe(sweep1.items.length)

    mockDb.markNotificationRead(sweep1.items[0].matb)
    expect(mockDb.getNotifications(false, now).unreadCount).toBe(sweep1.unreadCount - 1)

    mockDb.markAllNotificationsRead()
    expect(mockDb.getNotifications(false, now).unreadCount).toBe(0)

    mockDb.updateReminderSettings({ remindersEnabled: false })
    mockDb.createAssignment({
      classId: mockDb.getCourses()[0].id,
      title: 'Bài mới khi tắt chuông',
      dueDate: new Date(now + 3600000).toISOString(),
      priority: 'high',
      status: 'pending',
    })
    expect(mockDb.getNotifications(false, now).items.length).toBe(sweep1.items.length)
  })

  it('chặn tham gia 2 nhóm trong cùng bài tập và tự xóa nhóm khi thành viên cuối rời đi', () => {
    mockDb.resetAll()
    const g = mockDb.createAssignmentGroup(99, { deTai: 'Nhóm thử nghiệm', masv: 20210099 })
    expect(() => mockDb.createAssignmentGroup(99, { deTai: 'Nhóm trùng', masv: 20210099 })).toThrow(
      /đã tham gia một nhóm/,
    )
    mockDb.removeAssignmentGroupMember(g.manhom, 20210099)
    expect(mockDb.getAssignmentGroups(99)).toHaveLength(0)
  })
})
