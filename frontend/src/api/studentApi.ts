import { adaptClassChanges } from '@/lib/adapters/classAdapter'
import { getMockDb, sleep, getSimulatedLatency, setSimulatedLatency } from './mockProvider'
import { apiClient } from './client'
import { classApi, currentRole } from './classApi'
import {
  adaptCoursesListResponse,
  adaptCourseRawToViewModel,
  adaptViewModelToCoursePayload,
  adaptGradesListResponse,
  adaptGradeRawToViewModel,
  adaptAssignmentsListResponse,
  adaptAssignmentRawToViewModel,
  adaptViewModelToAssignmentPayload,
} from '@/lib/adapters'
import { adaptStudentProfileRaw } from '@/lib/profile.utils'
import type {
  Course,
  Assignment,
  AssignmentStatus,
  AssignmentPriority,
  AssignmentGroup,
  GroupMember,
  GradeRecord,
  GpaResponse,
  CpaResponse,
  StudyStats,
  CourseFilters,
  AssignmentFilters,
  ExtracurricularActivity,
  DrlSummary,
  ActivityCategory,
  GradeScores,
  AppNotification,
  NotificationListResponse,
  ReminderSettings,
  StudentProfile,
  StudentProfileUpdate,
} from '@/types/student'
import type { ApiGradeRaw } from '@/lib/adapters/gradeAdapter'

const toPositiveInt = (raw: string | number, label: string): number => {
  const value = typeof raw === 'number' ? raw : Number(String(raw).trim())
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${label} không hợp lệ: ${raw}`)
  }
  return value
}

const toMalh = (classId: string): number => toPositiveInt(classId, 'Mã lớp')

export const studentApi = {
  // Config & Administration
  getLatency: (): number => getSimulatedLatency(),
  setLatency: (ms: number): void => setSimulatedLatency(ms),
  resetDatabase: async (): Promise<void> => {
    await sleep()
    getMockDb().resetAll()
  },

  // Student Profile API (GET / PUT /students/me)
  profile: {
    getMe: async (signal?: AbortSignal): Promise<StudentProfile> => {
      const savedUser = localStorage.getItem('cnpm_current_user') ?? sessionStorage.getItem('cnpm_current_user')
      const fallbackUsername = savedUser ? ((JSON.parse(savedUser) as { username?: string }).username ?? 'sv_20210001') : 'sv_20210001'
      if (apiClient.getMode() === 'backend') {
        const res = await apiClient.request<{ data: Record<string, unknown> }>('/students/me', { signal })
        if (res?.data) return adaptStudentProfileRaw(res.data, fallbackUsername)
        throw new Error('Không thể tải hồ sơ sinh viên từ máy chủ')
      }
      await sleep()
      return getMockDb().getProfile()
    },

    updateMe: async (updates: StudentProfileUpdate): Promise<StudentProfile> => {
      const savedUser = localStorage.getItem('cnpm_current_user') ?? sessionStorage.getItem('cnpm_current_user')
      const fallbackUsername = savedUser ? ((JSON.parse(savedUser) as { username?: string }).username ?? 'sv_20210001') : 'sv_20210001'
      if (apiClient.getMode() === 'backend') {
        const payload = {
          ...updates,
          ngay_sinh: updates.ngaySinh,
          gioi_tinh: updates.gioiTinh,
          chuong_trinh: updates.chuongTrinh,
          trang_thai: updates.trangThai,
        }
        const res = await apiClient.request<{ data: Record<string, unknown> }>('/students/me', {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
        if (res?.data) return adaptStudentProfileRaw(res.data, fallbackUsername)
        throw new Error('Cập nhật hồ sơ sinh viên thất bại')
      }
      await sleep()
      return getMockDb().updateProfile(updates)
    },
  },

  // Courses basic CRUD API (Compatible with API Contract /courses)
  courses: {
    getAll: async (filters?: CourseFilters, signal?: AbortSignal): Promise<Course[]> => {
      if (apiClient.getMode() === 'backend') {
        if (filters?.scope !== 'catalog') return classApi.getMine(filters, signal)
        const queryParams = new URLSearchParams()
        if (filters?.search) queryParams.set('search', filters.search)
        if (filters?.semester) queryParams.set('semester', filters.semester)
        const qs = queryParams.toString() ? `?${queryParams.toString()}` : ''

        const res = await apiClient.request<unknown>(`/courses${qs}`, { signal })
        return adaptCoursesListResponse(res)
      }
      await sleep()
      return getMockDb().getCourses(filters)
    },

    getById: async (id: string, signal?: AbortSignal): Promise<Course> => {
      if (apiClient.getMode() === 'backend') {
        const res = await apiClient.request<{ data: unknown } | unknown>(`/courses/${id}`, { signal })
        const raw = res && typeof res === 'object' && 'data' in res ? (res as { data: unknown }).data : res
        if (raw) return adaptCourseRawToViewModel(raw as any)
        throw new Error(`Không tìm thấy môn học có ID: ${id}`)
      }
      await sleep()
      const course = getMockDb().getCourseById(id)
      if (!course) {
        throw new Error(`Không tìm thấy môn học có ID: ${id}`)
      }
      return course
    },

    create: async (data: Omit<Course, 'id' | 'createdAt' | 'updatedAt'>): Promise<Course> => {
      if (apiClient.getMode() === 'backend') {
        const payload = adaptViewModelToCoursePayload(data)
        if (currentRole() !== 'AD') {
          return classApi.createMine(payload)
        }
        const res = await apiClient.request<{ data: unknown } | unknown>('/courses', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        const raw = res && typeof res === 'object' && 'data' in res ? (res as { data: unknown }).data : res
        if (raw) return adaptCourseRawToViewModel(raw as any)
        throw new Error('Tạo học phần mới thất bại')
      }
      await sleep()
      return getMockDb().createCourse(data)
    },

    update: async (
      id: string,
      updates: Partial<Omit<Course, 'id' | 'createdAt'>>,
    ): Promise<Course> => {
      if (apiClient.getMode() === 'backend') {
        if (currentRole() !== 'AD') {
          return classApi.updateMine(toMalh(id), adaptClassChanges(updates))
        }
        const payload = adaptViewModelToCoursePayload(updates)
        const res = await apiClient.request<{ data: unknown } | unknown>(`/courses/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
        const raw = res && typeof res === 'object' && 'data' in res ? (res as { data: unknown }).data : res
        if (raw) return adaptCourseRawToViewModel(raw as any)
        throw new Error(`Cập nhật môn học ${id} thất bại`)
      }
      await sleep()
      return getMockDb().updateCourse(id, updates)
    },

    delete: async (id: string): Promise<{ success: boolean; id: string }> => {
      if (apiClient.getMode() === 'backend') {
        if (currentRole() !== 'AD') {
          await classApi.leave(toMalh(id))
          return { success: true, id }
        }
        await apiClient.request(`/courses/${id}`, { method: 'DELETE' })
        return { success: true, id }
      }
      await sleep()
      const success = getMockDb().deleteCourse(id)
      if (!success) {
        throw new Error(`Xóa môn học thất bại hoặc môn học không tồn tại`)
      }
      return { success: true, id }
    },
  },

  // Assignments CRUD & Groups API (Strict Backend Error Reporting, No Silent Fallbacks)
  assignments: {
    getAll: async (filters?: AssignmentFilters, signal?: AbortSignal): Promise<Assignment[]> => {
      if (apiClient.getMode() === 'backend') {
        const params = new URLSearchParams()
        if (filters?.classId && filters.classId !== 'all') {
          params.append('malh', String(toMalh(filters.classId)))
        }
        if (filters?.status && filters.status !== 'all') params.append('status', filters.status)
        if (filters?.priority && filters.priority !== 'all') params.append('priority', filters.priority)
        if (filters?.search?.trim()) params.append('search', filters.search.trim())
        const qs = params.toString() ? `?${params.toString()}` : ''
        const res = await apiClient.request<unknown>(`/assignments${qs}`, { signal })
        return adaptAssignmentsListResponse(res)
      }
      await sleep()
      return getMockDb().getAssignments(filters)
    },

    create: async (data: Omit<Assignment, 'id' | 'createdAt'>): Promise<Assignment> => {
      if (apiClient.getMode() === 'backend') {
        toMalh(data.classId)
        const payload = adaptViewModelToAssignmentPayload(data)
        const res = await apiClient.request<{ data: unknown } | unknown>('/assignments', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        const raw = res && typeof res === 'object' && 'data' in res ? (res as { data: unknown }).data : res
        if (raw) return adaptAssignmentRawToViewModel(raw as any)
        throw new Error('Tạo bài tập thất bại')
      }
      await sleep()
      return getMockDb().createAssignment(data)
    },

    update: async (
      id: string,
      updates: Partial<Omit<Assignment, 'id' | 'createdAt'>>,
    ): Promise<Assignment> => {
      if (apiClient.getMode() === 'backend') {
        const mabt = toPositiveInt(id, 'Mã bài tập')
        const payload = adaptViewModelToAssignmentPayload(updates)
        const res = await apiClient.request<{ data: unknown } | unknown>(`/assignments/${mabt}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
        const raw = res && typeof res === 'object' && 'data' in res ? (res as { data: unknown }).data : res
        if (raw) return adaptAssignmentRawToViewModel(raw as any)
        throw new Error(`Cập nhật bài tập ${id} thất bại`)
      }
      await sleep()
      return getMockDb().updateAssignment(id, updates)
    },

    updateStatus: async (
      id: string,
      patch: { status?: AssignmentStatus; priority?: AssignmentPriority; estimatedHours?: number },
    ): Promise<Assignment> => {
      if (apiClient.getMode() === 'backend') {
        const mabt = toPositiveInt(id, 'Mã bài tập')
        const res = await apiClient.request<{ data: unknown } | unknown>(`/assignments/${mabt}/status`, {
          method: 'PATCH',
          body: JSON.stringify(patch),
        })
        const raw = res && typeof res === 'object' && 'data' in res ? (res as { data: unknown }).data : res
        if (raw) return adaptAssignmentRawToViewModel(raw as any)
        throw new Error(`Cập nhật tiến độ bài tập ${id} thất bại`)
      }
      await sleep()
      return getMockDb().updateAssignmentStatus(id, patch)
    },

    toggleStatus: async (id: string): Promise<Assignment> => {
      if (apiClient.getMode() === 'backend') {
        const mabt = toPositiveInt(id, 'Mã bài tập')
        const res = await apiClient.request<{ data: unknown } | unknown>(`/assignments/${mabt}/toggle-status`, {
          method: 'PATCH',
        })
        const raw = res && typeof res === 'object' && 'data' in res ? (res as { data: unknown }).data : res
        if (raw) return adaptAssignmentRawToViewModel(raw as any)
        throw new Error(`Đổi trạng thái bài tập ${id} thất bại`)
      }
      await sleep()
      return getMockDb().toggleAssignmentStatus(id)
    },

    delete: async (id: string): Promise<{ success: boolean; id: string }> => {
      if (apiClient.getMode() === 'backend') {
        const mabt = toPositiveInt(id, 'Mã bài tập')
        await apiClient.request(`/assignments/${mabt}`, { method: 'DELETE' })
        return { success: true, id }
      }
      await sleep()
      const success = getMockDb().deleteAssignment(id)
      if (!success) {
        throw new Error(`Xóa bài tập thất bại hoặc bài tập không tồn tại`)
      }
      return { success: true, id }
    },

    // Assignment Groups API
    getGroups: async (mabt: string | number, signal?: AbortSignal): Promise<AssignmentGroup[]> => {
      if (apiClient.getMode() === 'backend') {
        const id = toPositiveInt(mabt, 'Mã bài tập')
        const res = await apiClient.request<{ data: AssignmentGroup[] } | AssignmentGroup[]>(
          `/assignments/${id}/groups`,
          { signal },
        )
        const data = res && typeof res === 'object' && 'data' in res ? (res as { data: AssignmentGroup[] }).data : res
        if (!Array.isArray(data)) throw new Error('Phản hồi danh sách nhóm không hợp lệ từ máy chủ')
        return data
      }
      await sleep()
      return getMockDb().getAssignmentGroups(mabt)
    },

    createGroup: async (
      mabt: string | number,
      data: { deTai: string; masv?: number },
    ): Promise<AssignmentGroup> => {
      if (apiClient.getMode() === 'backend') {
        const id = toPositiveInt(mabt, 'Mã bài tập')
        const res = await apiClient.request<{ data: AssignmentGroup } | AssignmentGroup>(`/assignments/${id}/groups`, {
          method: 'POST',
          body: JSON.stringify(data),
        })
        const raw = res && typeof res === 'object' && 'data' in res ? (res as { data: AssignmentGroup }).data : res
        if (raw) return raw as AssignmentGroup
        throw new Error('Tạo nhóm thất bại')
      }
      await sleep()
      return getMockDb().createAssignmentGroup(mabt, data)
    },

    updateGroup: async (
      manhom: number,
      data: { deTai: string },
    ): Promise<AssignmentGroup> => {
      if (apiClient.getMode() === 'backend') {
        const validManhom = toPositiveInt(manhom, 'Mã nhóm')
        const res = await apiClient.request<{ data: AssignmentGroup } | AssignmentGroup>(`/groups/${validManhom}`, {
          method: 'PUT',
          body: JSON.stringify(data),
        })
        const raw = res && typeof res === 'object' && 'data' in res ? (res as { data: AssignmentGroup }).data : res
        if (raw) return raw as AssignmentGroup
        throw new Error('Cập nhật nhóm thất bại')
      }
      await sleep()
      return getMockDb().updateAssignmentGroup(manhom, data)
    },

    deleteGroup: async (manhom: number): Promise<{ success: boolean; manhom: number }> => {
      if (apiClient.getMode() === 'backend') {
        const validManhom = toPositiveInt(manhom, 'Mã nhóm')
        await apiClient.request(`/groups/${validManhom}`, { method: 'DELETE' })
        return { success: true, manhom: validManhom }
      }
      await sleep()
      const success = getMockDb().deleteAssignmentGroup(manhom)
      if (!success) throw new Error('Xóa nhóm thất bại')
      return { success: true, manhom }
    },

    addMember: async (
      manhom: number,
      masv: number,
      memberInfo?: Partial<GroupMember>,
    ): Promise<{ success: boolean }> => {
      if (apiClient.getMode() === 'backend') {
        const validManhom = toPositiveInt(manhom, 'Mã nhóm')
        const validMasv = toPositiveInt(masv, 'Mã sinh viên')
        await apiClient.request(`/groups/${validManhom}/members/${validMasv}`, { method: 'POST' })
        return { success: true }
      }
      await sleep()
      getMockDb().addAssignmentGroupMember(manhom, masv, memberInfo)
      return { success: true }
    },

    removeMember: async (manhom: number, masv: number): Promise<{ success: boolean }> => {
      if (apiClient.getMode() === 'backend') {
        const validManhom = toPositiveInt(manhom, 'Mã nhóm')
        const validMasv = toPositiveInt(masv, 'Mã sinh viên')
        await apiClient.request(`/groups/${validManhom}/members/${validMasv}`, { method: 'DELETE' })
        return { success: true }
      }
      await sleep()
      getMockDb().removeAssignmentGroupMember(manhom, masv)
      return { success: true }
    },
  },

  // Grades API (Compatible with API Contract /students/me/grades)
  grades: {
    getAll: async (signal?: AbortSignal): Promise<GradeRecord[]> => {
      if (apiClient.getMode() === 'backend') {
        const res = await apiClient.request<unknown>('/students/me/grades', { signal })
        return adaptGradesListResponse(res)
      }
      await sleep()
      return getMockDb().getGrades()
    },

    getGpa: async (semester?: string, signal?: AbortSignal): Promise<GpaResponse> => {
      if (apiClient.getMode() === 'backend') {
        const qs = semester && semester !== 'all' ? `?semester=${encodeURIComponent(semester)}` : ''
        const res = await apiClient.request<{ data: GpaResponse }>(`/students/me/gpa${qs}`, { signal })
        if (res?.data) return res.data
        throw new Error('Không thể lấy GPA học kỳ')
      }
      await sleep()
      return getMockDb().getGpa(semester)
    },

    getCpa: async (signal?: AbortSignal): Promise<CpaResponse> => {
      if (apiClient.getMode() === 'backend') {
        const res = await apiClient.request<{ data: CpaResponse }>('/students/me/cpa', { signal })
        if (res?.data) return res.data
        throw new Error('Không thể lấy CPA tích lũy')
      }
      await sleep()
      return getMockDb().getCpa()
    },

    /** `classId` là malh; null = xóa trắng đầu điểm. */
    update: async (classId: string, scores: GradeScores): Promise<GradeRecord> => {
      if (apiClient.getMode() === 'backend') {
        const res = await apiClient.request<{ data: ApiGradeRaw }>(`/students/me/grades/${toMalh(classId)}`, {
          method: 'PUT',
          body: JSON.stringify(scores),
        })
        if (res?.data) return adaptGradeRawToViewModel(res.data)
        throw new Error(`Cập nhật điểm cho lớp ${classId} thất bại`)
      }
      await sleep()
      return getMockDb().updateGrade(classId, scores)
    },

    delete: async (classId: string): Promise<void> => {
      if (apiClient.getMode() === 'backend') {
        await apiClient.request(`/students/me/grades/${toMalh(classId)}`, { method: 'DELETE' })
        return
      }
      await sleep()
      getMockDb().deleteGrade(classId)
    },
  },

  // Study Stats API
  stats: {
    getOverview: async (): Promise<StudyStats> => {
      if (apiClient.getMode() === 'backend') {
        const res = await apiClient.request<{ data: any } | any>('/students/me/stats')
        const raw = res && typeof res === 'object' && 'data' in res ? res.data : res
        if (raw) {
          return {
            totalCourses: Number(raw.totalCourses) || 0,
            activeCourses: Number(raw.activeCourses) || 0,
            totalCredits: Number(raw.totalCredits) || 0,
            completedCredits: Number(raw.completedCredits) || 0,
            overallGpa10: Number(raw.overallGpa10) || 0,
            overallGpa4: Number(raw.overallGpa4) || 0,
            totalAssignments: Number(raw.totalAssignments) || 0,
            pendingAssignments: Number(raw.pendingAssignments) || 0,
            completedAssignments: Number(raw.completedAssignments) || 0,
            urgentDeadlinesCount: Number(raw.urgentDeadlinesCount) || 0,
          }
        }
        throw new Error('Không thể lấy dữ liệu thống kê từ máy chủ')
      }
      await sleep()
      return getMockDb().getStats()
    },
  },

  // Extracurricular Activities & DRL API
  activities: {
    getAll: async (
      category?: ActivityCategory | 'all',
      registeredOnly?: boolean,
    ): Promise<ExtracurricularActivity[]> => {
      if (apiClient.getMode() === 'backend') {
        const params = new URLSearchParams()
        if (category && category !== 'all') params.append('category', category)
        if (registeredOnly) params.append('registeredOnly', 'true')
        const qs = params.toString() ? `?${params.toString()}` : ''
        const res = await apiClient.request<{ data: any[] } | any[]>(`/activities${qs}`)
        const items = Array.isArray(res) ? res : res && typeof res === 'object' && 'data' in res ? res.data : []
        return items as ExtracurricularActivity[]
      }
      await sleep()
      return getMockDb().getActivities(category, registeredOnly)
    },

    toggleRegister: async (id: string): Promise<ExtracurricularActivity> => {
      if (apiClient.getMode() === 'backend') {
        const res = await apiClient.request<{ data: any } | any>(`/activities/${id}/toggle`, {
          method: 'POST',
        })
        const raw = res && typeof res === 'object' && 'data' in res ? res.data : res
        return raw as ExtracurricularActivity
      }
      await sleep()
      return getMockDb().toggleActivityRegistration(id)
    },

    attend: async (id: string): Promise<ExtracurricularActivity> => {
      if (apiClient.getMode() === 'backend') {
        const res = await apiClient.request<{ data: any } | any>(`/activities/${id}/attend`, { method: 'POST' })
        const raw = res && typeof res === 'object' && 'data' in res ? res.data : res
        return raw as ExtracurricularActivity
      }
      await sleep()
      return getMockDb().attendActivity(id)
    },

    getDrlSummary: async (): Promise<DrlSummary> => {
      if (apiClient.getMode() === 'backend') {
        const res = await apiClient.request<{ data: any } | any>('/activities/drl-summary')
        const raw = res && typeof res === 'object' && 'data' in res ? res.data : res
        return raw as DrlSummary
      }
      await sleep()
      return getMockDb().getDrlSummary()
    },
  },

  // Notifications & Deadline Reminder Settings API (FR-09, FR-10)
  notifications: {
    list: async (unreadOnly = false, signal?: AbortSignal): Promise<NotificationListResponse> => {
      if (apiClient.getMode() === 'backend') {
        const qs = unreadOnly ? '?unreadOnly=true' : ''
        const res = await apiClient.request<{ data: NotificationListResponse }>(`/notifications${qs}`, { signal })
        if (res?.data) return res.data
        throw new Error('Không thể tải danh sách thông báo')
      }
      await sleep()
      return getMockDb().getNotifications(unreadOnly)
    },

    markRead: async (matb: number): Promise<AppNotification> => {
      const validId = toPositiveInt(matb, 'Mã thông báo')
      if (apiClient.getMode() === 'backend') {
        const res = await apiClient.request<{ data: AppNotification }>(`/notifications/${validId}/read`, {
          method: 'PATCH',
        })
        if (res?.data) return res.data
        throw new Error('Không thể đánh dấu thông báo đã đọc')
      }
      await sleep()
      return getMockDb().markNotificationRead(validId)
    },

    markAllRead: async (): Promise<{ updatedCount: number }> => {
      if (apiClient.getMode() === 'backend') {
        const res = await apiClient.request<{ data: { updatedCount: number } }>('/notifications/read-all', {
          method: 'PATCH',
        })
        if (res?.data) return res.data
        throw new Error('Không thể đánh dấu tất cả thông báo đã đọc')
      }
      await sleep()
      return getMockDb().markAllNotificationsRead()
    },

    getSettings: async (signal?: AbortSignal): Promise<ReminderSettings> => {
      if (apiClient.getMode() === 'backend') {
        const res = await apiClient.request<{ data: ReminderSettings }>('/notifications/settings', { signal })
        if (res?.data) return res.data
        throw new Error('Không thể tải cấu hình nhắc việc')
      }
      await sleep()
      return getMockDb().getReminderSettings()
    },

    updateSettings: async (patch: Partial<ReminderSettings>): Promise<ReminderSettings> => {
      if (apiClient.getMode() === 'backend') {
        const res = await apiClient.request<{ data: ReminderSettings }>('/notifications/settings', {
          method: 'PUT',
          body: JSON.stringify(patch),
        })
        if (res?.data) return res.data
        throw new Error('Cập nhật cấu hình nhắc việc thất bại')
      }
      await sleep()
      return getMockDb().updateReminderSettings(patch)
    },
  },
}
