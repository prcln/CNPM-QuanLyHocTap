/**
 * Mock Provider abstraction.
 * Decouples the application from mockDb so that mockDb is completely optional
 * and safely removable if needed, without breaking compilation or runtime.
 */
import { getSimulatedLatency, setSimulatedLatency, sleep } from '@/lib/latency'
import type {
  Course,
  Assignment,
  AssignmentStatus,
  AssignmentPriority,
  AssignmentGroup,
  GroupMember,
  GradeRecord,
  GradeScores,
  GpaResponse,
  CpaResponse,
  StudyStats,
  CourseFilters,
  AssignmentFilters,
  ExtracurricularActivity,
  DrlSummary,
  ActivityCategory,
  AppNotification,
  NotificationListResponse,
  ReminderSettings,
  StudentProfile,
  StudentProfileUpdate,
} from '@/types/student'

// Import mockDb from mock layer (preserved per Guardrail G1)
import { mockDb } from './mockDb'

export interface MockDbInterface {
  resetAll: () => void
  getCourses: (filters?: CourseFilters) => Course[]
  getCourseById: (id: string) => Course | undefined
  createCourse: (data: Omit<Course, 'id' | 'createdAt' | 'updatedAt'>) => Course
  updateCourse: (id: string, updates: Partial<Omit<Course, 'id' | 'createdAt'>>) => Course
  deleteCourse: (id: string) => boolean
  getAssignments: (filters?: AssignmentFilters) => Assignment[]
  createAssignment: (data: Omit<Assignment, 'id' | 'createdAt'>) => Assignment
  updateAssignment: (id: string, updates: Partial<Omit<Assignment, 'id' | 'createdAt'>>) => Assignment
  updateAssignmentStatus: (
    id: string,
    patch: { status?: AssignmentStatus; priority?: AssignmentPriority; estimatedHours?: number },
  ) => Assignment
  toggleAssignmentStatus: (id: string) => Assignment
  deleteAssignment: (id: string) => boolean
  getAssignmentGroups: (mabt: string | number) => AssignmentGroup[]
  createAssignmentGroup: (mabt: string | number, data: { deTai: string; masv?: number }) => AssignmentGroup
  updateAssignmentGroup: (manhom: number, data: { deTai: string }) => AssignmentGroup
  deleteAssignmentGroup: (manhom: number) => boolean
  addAssignmentGroupMember: (manhom: number, masv: number, memberInfo?: Partial<GroupMember>) => boolean
  removeAssignmentGroupMember: (manhom: number, masv: number) => boolean
  getGrades: () => GradeRecord[]
  updateGrade: (classId: string, scores: GradeScores) => GradeRecord
  deleteGrade: (classId: string) => boolean
  getGpa: (semester?: string) => GpaResponse
  getCpa: () => CpaResponse
  getStats: () => StudyStats
  getActivities: (category?: ActivityCategory | 'all', registeredOnly?: boolean) => ExtracurricularActivity[]
  toggleActivityRegistration: (id: string) => ExtracurricularActivity
  attendActivity: (id: string) => ExtracurricularActivity
  getDrlSummary: () => DrlSummary
  getReminderSettings: () => ReminderSettings
  updateReminderSettings: (patch: Partial<ReminderSettings>) => ReminderSettings
  getNotifications: (unreadOnly?: boolean, nowMs?: number) => NotificationListResponse
  markNotificationRead: (matb: number) => AppNotification
  markAllNotificationsRead: () => { updatedCount: number }
  getProfile: () => StudentProfile
  updateProfile: (updates: StudentProfileUpdate) => StudentProfile
}

const fallbackStub: MockDbInterface = {
  resetAll: () => {},
  getCourses: () => [],
  getCourseById: () => undefined,
  createCourse: (d) =>
    ({
      ...d,
      id: String(Date.now()),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }) as any,
  updateCourse: (id, u) => ({ ...u, id }) as any,
  deleteCourse: () => true,
  getAssignments: () => [],
  createAssignment: (d) => ({ ...d, id: String(Date.now()), createdAt: new Date().toISOString() }) as any,
  updateAssignment: (id, u) => ({ ...u, id }) as any,
  updateAssignmentStatus: (id, p) => ({ id, ...p }) as any,
  toggleAssignmentStatus: (id) => ({ id, status: 'completed' }) as any,
  deleteAssignment: () => true,
  getAssignmentGroups: () => [],
  createAssignmentGroup: (mabt, d) => ({
    manhom: Date.now(),
    mabt: Number(String(mabt).replace(/\D/g, '')) || 1,
    deTai: d.deTai,
    members: d.masv ? [{ masv: d.masv, hoten: 'Sinh viên' }] : [],
    createdAt: new Date().toISOString(),
  }),
  updateAssignmentGroup: (manhom, d) => ({ manhom, mabt: 1, deTai: d.deTai }),
  deleteAssignmentGroup: () => true,
  addAssignmentGroupMember: () => true,
  removeAssignmentGroupMember: () => true,
  getGrades: () => [],
  updateGrade: (id, s) => ({ id, ...s }) as any,
  deleteGrade: () => false,
  getGpa: () => ({
    semester: null,
    gpa4: 0,
    gpa10: 0,
    totalCredits: 0,
    passedCredits: 0,
    failedCredits: 0,
    standing: null,
    semesters: [],
  }),
  getCpa: () => ({
    cpa: 0,
    gpa10: 0,
    totalCredits: 0,
    totalAccumulatedCredits: 0,
    failedCredits: 0,
    standing: null,
  }),
  getStats: () => ({
    totalCourses: 0,
    activeCourses: 0,
    totalCredits: 0,
    completedCredits: 0,
    overallGpa10: 0,
    overallGpa4: 0,
    totalAssignments: 0,
    pendingAssignments: 0,
    completedAssignments: 0,
    urgentDeadlinesCount: 0,
  }),
  getActivities: () => [],
  toggleActivityRegistration: (id) => ({ id, registered: true }) as any,
  attendActivity: (id) => ({ id, registered: true, attended: true }) as any,
  getDrlSummary: () => ({
    totalDrl: 70,
    rank: 'Khá',
    nextRankTarget: 80,
    criteriaBreakdown: [],
  }),
  getReminderSettings: () => ({
    remindersEnabled: true,
    leadHours: [72, 24, 3],
    remindOverdue: true,
    remindActivities: true,
    timezone: 'Asia/Ho_Chi_Minh',
  }),
  updateReminderSettings: (p) =>
    ({
      remindersEnabled: true,
      leadHours: [72, 24, 3],
      remindOverdue: true,
      remindActivities: true,
      timezone: 'Asia/Ho_Chi_Minh',
      ...p,
    }) as ReminderSettings,
  getNotifications: () => ({ items: [], unreadCount: 0 }),
  markNotificationRead: (matb) => ({ matb, daDoc: true }) as any,
  markAllNotificationsRead: () => ({ updatedCount: 0 }),
  getProfile: () => ({
    masv: 20210001,
    username: 'sv_20210001',
    hoten: 'Nguyễn Văn An',
    ngaySinh: '2003-05-15',
    gioiTinh: 'Nam',
    email: 'an.nv210001@sis.hust.edu.vn',
    khoa: 66,
    lop: 'K66 - CNPM 01',
    chuongTrinh: 'CNPM',
    truong: 'Trường CNTT & TT',
    trangThai: 'Đang học',
    cpa: 0,
    gpa10: 0,
    totalCredits: 0,
    totalAccumulatedCredits: 0,
    failedCredits: 0,
    standing: null,
  }),
  updateProfile: (u) => ({ masv: 20210001, username: 'sv_20210001', hoten: u.hoten ?? '', ...u }) as any,
}

export const getMockDb = (): MockDbInterface => {
  return mockDb || fallbackStub
}

export { getSimulatedLatency, setSimulatedLatency, sleep }

