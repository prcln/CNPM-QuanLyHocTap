import { apiClient } from './client'
import { adaptClassDto } from '@/lib/adapters/classAdapter'
import type { ApiClassDto, ApiClassScheduleDto } from '@/types/academic'
import type { Course, CourseFilters } from '@/types/student'
import type { UserRole } from '@/types/auth'

const currentRole = (): UserRole | undefined => {
  const saved = localStorage.getItem('cnpm_current_user') ?? sessionStorage.getItem('cnpm_current_user')
  return saved ? (JSON.parse(saved) as { role?: UserRole }).role : undefined
}

const getData = async <T>(endpoint: string): Promise<T[]> =>
  (await apiClient.request<{ data?: T[] }>(endpoint)).data ?? []

const matches = (course: Course, filters?: CourseFilters): boolean => {
  const q = filters?.search?.trim().toLowerCase()
  if (q && ![course.code, course.name, course.instructor, course.classCode ?? ''].some((v) => v.toLowerCase().includes(q))) {
    return false
  }
  if (filters?.status && filters.status !== 'all' && course.status !== filters.status) return false
  if (filters?.semester && filters.semester !== 'all' && course.semester !== filters.semester) return false
  return true
}

export const classApi = {
  /** Lớp của tôi: SV lấy lớp đang học, GV lấy lớp phụ trách, AD lấy tất cả. */
  getMine: async (filters?: CourseFilters): Promise<Course[]> => {
    const role = currentRole()
    const base = role === 'GV' ? '/lecturers/me' : '/students/me'
    const [classes, schedules] =
      role === 'AD'
        ? [await getData<ApiClassDto>('/classes?limit=100'), []]
        : await Promise.all([
            getData<ApiClassDto>(`${base}/classes`),
            getData<ApiClassScheduleDto>(`${base}/schedule`),
          ])
    return classes.map((c) => adaptClassDto(c, schedules)).filter((c) => matches(c, filters))
  },

  getOpen: async (): Promise<Course[]> =>
    (await getData<ApiClassDto>('/classes/open?limit=100')).map((c) => adaptClassDto(c)),

  register: async (malh: number): Promise<void> => {
    await apiClient.request(`/students/me/classes/${malh}`, { method: 'POST' })
  },

  unregister: async (malh: number): Promise<void> => {
    await apiClient.request(`/students/me/classes/${malh}`, { method: 'DELETE' })
  },
}
