import { apiClient } from './client'
import { getMockDb, sleep } from './mockProvider'
import type { ScheduleSession, Semester } from '@/lib/schedule'
import type { ApiClassDto } from '@/types/academic'
import type { UserRole } from '@/types/auth'
import type { DayOfWeek } from '@/types/student'

export interface SessionInput {
  ngayTrongTuan: number
  tietBatDau: number
  tietKetThuc: number
  diaDiem: string
  phongHoc: string
  tuanHoc: number[]
}

const MOCK_DAY: Record<DayOfWeek, number> = {
  Monday: 2,
  Tuesday: 3,
  Wednesday: 4,
  Thursday: 5,
  Friday: 6,
  Saturday: 7,
  Sunday: 8,
}

const isBackend = () => apiClient.getMode() === 'backend'

const getData = async <T>(endpoint: string): Promise<T> => (await apiClient.request<{ data: T }>(endpoint)).data

const send = async (endpoint: string, method: string, body?: unknown) => {
  await apiClient.request(endpoint, { method, body: body ? JSON.stringify(body) : undefined })
}

/** Chế độ mock: mỗi môn đang học thành một buổi hằng tuần. */
const mockSessions = async (): Promise<ScheduleSession[]> => {
  await sleep()
  const courses = await getMockDb().getCourses({ status: 'active' })
  return courses.map((c, index) => {
    const [start = '', end = ''] = c.schedule.timeSlot.split('-').map((t) => t.trim())
    return {
      malichhoc: index + 1,
      malh: index + 1,
      ngayTrongTuan: MOCK_DAY[c.schedule.dayOfWeek],
      tietBatDau: c.schedule.startPeriod ?? 1,
      tietKetThuc: c.schedule.endPeriod ?? 1,
      gioBatDau: start,
      gioKetThuc: end,
      diaDiem: c.schedule.room,
      phongHoc: c.schedule.room || null,
      tuanHoc: c.schedule.weeks ?? [],
      malop: c.classCode ?? c.code,
      mahp: c.code,
      tenHocPhan: c.name,
      loai: c.classType ?? null,
      hocKy: c.semester,
      giangVien: [c.instructor],
    }
  })
}

export const scheduleApi = {
  /** SV: lớp đang học; GV: lớp phụ trách; AD: toàn bộ. */
  getSchedule: async (role: UserRole | undefined): Promise<ScheduleSession[]> => {
    if (!isBackend()) return mockSessions()
    const path = role === 'AD' ? '/schedules' : role === 'GV' ? '/lecturers/me/schedule' : '/students/me/schedule'
    return getData<ScheduleSession[]>(path)
  },

  getSemesters: async (): Promise<Semester[]> => {
    if (isBackend()) return getData<Semester[]>('/semesters')
    const codes = [...new Set((await mockSessions()).map((s) => s.hocKy))]
    return codes.map((hocKy) => ({ hocKy, ngayBatDau: '2026-09-07', soTuan: 20 }))
  },

  getClasses: () => getData<ApiClassDto[]>('/classes?limit=100'),

  createSession: (malh: number, input: SessionInput) => send(`/classes/${malh}/schedule`, 'POST', input),

  updateSession: (malichhoc: number, input: SessionInput) => send(`/schedules/${malichhoc}`, 'PUT', input),

  removeSession: (malichhoc: number) => send(`/schedules/${malichhoc}`, 'DELETE'),

  saveSemester: ({ hocKy, ...body }: Semester) => send(`/semesters/${hocKy}`, 'PUT', body),
}
