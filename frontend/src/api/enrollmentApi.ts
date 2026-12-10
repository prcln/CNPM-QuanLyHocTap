import { apiClient } from './client'
import { getMockDb, sleep } from './mockProvider'
import { periodRange, type ClassSession, type EnrolledClass } from '@/lib/dashboard'
import type { DayOfWeek } from '@/types/student'
import type { Semester } from '@/lib/schedule'

interface RawClass {
  malh: number
  mahp: string
  tenHocPhan: string
  tinChi: number
}

interface RawSession {
  malichhoc: number
  mahp: string
  tenHocPhan: string
  ngayTrongTuan: number
  tietBatDau: number
  tietKetThuc: number
  diaDiem?: string | null
  phongHoc?: string | null
  hocKy: string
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

const mockCourses = async () => {
  await sleep()
  return getMockDb().getCourses({ status: 'active' })
}

/** Lớp và lịch học của chính sinh viên đang đăng nhập (/students/me/*). */
export const enrollmentApi = {
  getMyClasses: async (): Promise<EnrolledClass[]> => {
    if (apiClient.getMode() === 'backend') {
      const { data } = await apiClient.request<{ data: RawClass[] }>('/students/me/classes')
      return data.map((c) => ({
        classId: String(c.malh),
        code: c.mahp.trim(),
        name: c.tenHocPhan,
        credits: Number(c.tinChi) || 0,
      }))
    }
    return (await mockCourses()).map((c) => ({ classId: c.id, code: c.code, name: c.name, credits: c.credits }))
  },

  getMySchedule: async (): Promise<ClassSession[]> => {
    if (apiClient.getMode() === 'backend') {
      const [{ data }, semesters] = await Promise.all([
        apiClient.request<{ data: RawSession[] }>('/students/me/schedule'),
        apiClient.request<{ data: Semester[] }>('/semesters'),
      ])
      return data.map((s) => ({
        id: String(s.malichhoc),
        code: s.mahp.trim(),
        name: s.tenHocPhan,
        day: s.ngayTrongTuan,
        time: periodRange(s.tietBatDau, s.tietKetThuc),
        room: (s.phongHoc || s.diaDiem || '').trim() || 'Chưa xếp phòng',
        semester: semesters.data.find((k) => k.hocKy === s.hocKy),
        weeks: s.tuanHoc,
      }))
    }
    return (await mockCourses()).map((c) => ({
      id: c.id,
      code: c.code,
      name: c.name,
      day: MOCK_DAY[c.schedule.dayOfWeek],
      time: c.schedule.timeSlot,
      room: c.schedule.room,
    }))
  },
}
