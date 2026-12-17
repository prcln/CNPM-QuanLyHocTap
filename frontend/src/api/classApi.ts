import { apiClient } from './client'
import { adaptClassDto } from '@/lib/adapters/classAdapter'
import type { ApiClassDto, ApiClassScheduleDto } from '@/types/academic'
import type { Course, CourseFilters } from '@/types/student'
import type { UserRole } from '@/types/auth'

export const currentRole = (): UserRole | undefined => {
  const saved = localStorage.getItem('cnpm_current_user') ?? sessionStorage.getItem('cnpm_current_user')
  return saved ? (JSON.parse(saved) as { role?: UserRole }).role : undefined
}

const getData = async <T>(endpoint: string, signal?: AbortSignal): Promise<T[]> =>
  (await apiClient.request<{ data?: T[] }>(endpoint, { signal })).data ?? []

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
  getMine: async (filters?: CourseFilters, signal?: AbortSignal): Promise<Course[]> => {
    const role = currentRole()
    const base = role === 'GV' ? '/lecturers/me' : '/students/me'
    const [classes, schedules] = await Promise.all([
      getData<ApiClassDto>(role === 'AD' ? '/classes?limit=100' : `${base}/classes`, signal),
      getData<ApiClassScheduleDto>(role === 'AD' ? '/schedules' : `${base}/schedule`, signal),
    ])
    return classes.map((c) => adaptClassDto(c, schedules)).filter((c) => matches(c, filters))
  },

  getOpen: async (signal?: AbortSignal): Promise<Course[]> =>
    (await getData<ApiClassDto>('/classes/open?limit=100', signal)).map((c) => adaptClassDto(c)),

  /** Sinh viên tự tạo và ghi danh lớp học phần (kèm `trongso_qt`, học kỳ, số tín chỉ). */
  createMine: async (payload: Record<string, unknown>): Promise<Course> => {
    const res = await apiClient.request<{ data: ApiClassDto }>('/students/me/classes', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    if (res?.data) return adaptClassDto(res.data)
    throw new Error('Tạo lớp học phần mới thất bại')
  },

  /** Sinh viên cập nhật lớp học phần mình đang học (`trongso_qt`, học kỳ, tín chỉ, tên môn). */
  updateMine: async (malh: number, payload: Record<string, unknown>): Promise<Course> => {
    const res = await apiClient.request<{ data: ApiClassDto }>(`/students/me/classes/${malh}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
    if (res?.data) return adaptClassDto(res.data)
    throw new Error(`Cập nhật lớp học phần ${malh} thất bại`)
  },

  register: async (malh: number): Promise<void> => {
    await apiClient.request(`/students/me/classes/${malh}`, { method: 'POST' })
  },

  unregister: async (malh: number): Promise<void> => {
    await apiClient.request(`/students/me/classes/${malh}`, { method: 'DELETE' })
  },
}
