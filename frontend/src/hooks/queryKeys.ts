import type { CourseFilters, AssignmentFilters } from '@/types/student'

export const studentQueryKeys = {
  // Courses keys
  courses: {
    all: ['courses'] as const,
    lists: () => [...studentQueryKeys.courses.all, 'list'] as const,
    list: (filters?: CourseFilters) => [...studentQueryKeys.courses.lists(), filters ?? {}] as const,
    details: () => [...studentQueryKeys.courses.all, 'detail'] as const,
    detail: (id: string) => [...studentQueryKeys.courses.details(), id] as const,
  },

  // Assignments keys
  assignments: {
    all: ['assignments'] as const,
    lists: () => [...studentQueryKeys.assignments.all, 'list'] as const,
    list: (filters?: AssignmentFilters) => [...studentQueryKeys.assignments.lists(), filters ?? {}] as const,
    detail: (id: string) => [...studentQueryKeys.assignments.all, 'detail', id] as const,
    groups: (mabt?: string | number) => [...studentQueryKeys.assignments.all, 'groups', String(mabt)] as const,
  },

  // Grades keys
  grades: {
    all: ['grades'] as const,
    list: () => [...studentQueryKeys.grades.all, 'list'] as const,
    gpa: (semester?: string) => [...studentQueryKeys.grades.all, 'gpa', semester ?? 'latest'] as const,
    cpa: () => [...studentQueryKeys.grades.all, 'cpa'] as const,
  },

  // Study Stats keys
  stats: {
    all: ['stats'] as const,
    overview: () => [...studentQueryKeys.stats.all, 'overview'] as const,
  },

  // Lớp & lịch học của sinh viên hiện tại
  enrollment: {
    classes: () => ['enrollment', 'classes'] as const,
    schedule: () => ['enrollment', 'schedule'] as const,
  },

  // Thời khóa biểu
  schedule: {
    sessions: (role?: string) => ['schedule', 'sessions', role ?? 'SV'] as const,
    semesters: () => ['schedule', 'semesters'] as const,
    classes: () => ['schedule', 'classes'] as const,
  },

  // Tài liệu học tập
  documents: {
    all: ['documents'] as const,
    list: (search: string, classId: string, folder: string) => ['documents', { search, classId, folder }] as const,
    folders: () => ['documents', 'folders'] as const,
    preview: (matl: number, version: number) => ['documents', 'preview', matl, version] as const,
  },

  // Activities & DRL keys
  activities: {
    all: ['activities'] as const,
    list: (category?: string, registeredOnly?: boolean) =>
      [...studentQueryKeys.activities.all, 'list', { category, registeredOnly }] as const,
    drlSummary: () => [...studentQueryKeys.activities.all, 'drl'] as const,
  },

  // Notifications & Reminder settings keys
  notifications: {
    all: ['notifications'] as const,
    list: (unreadOnly = false) => [...studentQueryKeys.notifications.all, 'list', { unreadOnly }] as const,
    settings: () => [...studentQueryKeys.notifications.all, 'settings'] as const,
  },

  // Student Profile keys
  profile: {
    all: ['profile'] as const,
    me: () => [...studentQueryKeys.profile.all, 'me'] as const,
  },
}


