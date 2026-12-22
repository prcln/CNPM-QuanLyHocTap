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
import {
  INITIAL_COURSES,
  INITIAL_ASSIGNMENTS,
  INITIAL_ASSIGNMENT_GROUPS,
  INITIAL_GRADES,
  INITIAL_ACTIVITIES,
  INITIAL_DRL_SUMMARY,
} from './mock/mockData'
import { toGradeRecord, summarize, computeCourseGrade, evaluationSemester, DEFAULT_PROCESS_WEIGHT } from '@/lib/score.utils'
import {
  DEFAULT_REMINDER_LEAD_HOURS,
  DEFAULT_TIMEZONE,
  formatDeadlineInTimezone,
  parseDeadlineInput,
  resolveTimezone,
} from '@/lib/deadline.utils'
import { getSimulatedLatency, setSimulatedLatency, sleep } from '@/lib/latency'

export { getSimulatedLatency, setSimulatedLatency, sleep }

interface MockStoredProfile {
  masv: number
  matk: number
  username: string
  hoten: string
  ngaySinh: string | null
  gioiTinh: string
  email: string
  khoa: number | null
  lop: string
  chuongTrinh: string
  truong: string
  trangThai: string
}

interface DbSchema {
  profile: MockStoredProfile
  courses: Course[]
  assignments: Assignment[]
  groups: AssignmentGroup[]
  grades: GradeRecord[]
  activities: ExtracurricularActivity[]
  drlSummary: DrlSummary
  notifications: AppNotification[]
  reminderSettings: ReminderSettings
}

const INITIAL_PROFILE: MockStoredProfile = {
  masv: 20210001,
  matk: 3,
  username: 'sv_20210001',
  hoten: 'Nguyễn Văn An',
  ngaySinh: '2003-05-15',
  gioiTinh: 'Nam',
  email: 'an.nv210001@sis.hust.edu.vn',
  khoa: 66,
  lop: 'K66 - CNPM 01',
  chuongTrinh: 'Kỹ thuật Phần mềm (CNPM)',
  truong: 'Trường Công nghệ Thông tin & Truyền thông',
  trangThai: 'Đang học',
}

const INITIAL_REMINDER_SETTINGS: ReminderSettings = {
  remindersEnabled: true,
  leadHours: [...DEFAULT_REMINDER_LEAD_HOURS],
  remindOverdue: true,
  remindActivities: true,
  timezone: DEFAULT_TIMEZONE,
}

// In-memory database store (pure RAM, no localStorage persistence)
let inMemoryDb: DbSchema = {
  profile: { ...INITIAL_PROFILE },
  courses: [...INITIAL_COURSES],
  assignments: [...INITIAL_ASSIGNMENTS],
  groups: [...INITIAL_ASSIGNMENT_GROUPS],
  grades: [...INITIAL_GRADES],
  activities: [...INITIAL_ACTIVITIES],
  drlSummary: { ...INITIAL_DRL_SUMMARY },
  notifications: [],
  reminderSettings: { ...INITIAL_REMINDER_SETTINGS },
}

const loadDb = (): DbSchema => {
  return inMemoryDb
}

const saveDb = (db: DbSchema): void => {
  inMemoryDb = db
}

export const mockDb = {
  // Reset all to initial state
  resetAll: (): void => {
    const fresh: DbSchema = {
      profile: JSON.parse(JSON.stringify(INITIAL_PROFILE)),
      courses: JSON.parse(JSON.stringify(INITIAL_COURSES)),
      assignments: JSON.parse(JSON.stringify(INITIAL_ASSIGNMENTS)),
      groups: JSON.parse(JSON.stringify(INITIAL_ASSIGNMENT_GROUPS)),
      grades: JSON.parse(JSON.stringify(INITIAL_GRADES)),
      activities: JSON.parse(JSON.stringify(INITIAL_ACTIVITIES)),
      drlSummary: JSON.parse(JSON.stringify(INITIAL_DRL_SUMMARY)),
      notifications: [],
      reminderSettings: JSON.parse(JSON.stringify(INITIAL_REMINDER_SETTINGS)),
    }
    saveDb(fresh)
  },

  // Courses CRUD
  getCourses: (filters?: CourseFilters): Course[] => {
    const db = loadDb()
    let list = db.courses.filter((c) => !c.deletedAt)

    if (filters?.search) {
      const q = filters.search.toLowerCase().trim()
      list = list.filter(
        (c) =>
          c.code.toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          c.schedule.room.toLowerCase().includes(q),
      )
    }

    if (filters?.status && filters.status !== 'all') {
      list = list.filter((c) => c.status === filters.status)
    }

    if (filters?.semester && filters.semester !== 'all') {
      list = list.filter((c) => c.semester === filters.semester)
    }

    return list
  },

  getCourseById: (id: string): Course | undefined => {
    const db = loadDb()
    return db.courses.find((c) => c.id === id && !c.deletedAt)
  },

  createCourse: (data: Omit<Course, 'id' | 'createdAt' | 'updatedAt'>): Course => {
    const db = loadDb()
    const now = new Date().toISOString()
    const trongSoQt = data.trongSoQt ?? DEFAULT_PROCESS_WEIGHT
    const newCourse: Course = {
      ...data,
      trongSoQt,
      id: `c-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: now,
      updatedAt: now,
    }

    // Automatically create a default grade record for this course
    const newGrade = toGradeRecord({
      id: `g-${newCourse.id}`,
      classId: newCourse.id,
      courseName: newCourse.name,
      courseCode: newCourse.code,
      credits: newCourse.credits,
      semester: newCourse.semester,
      diemQt: null,
      diemCk: null,
      trongSoQt,
      createdAt: now,
      updatedAt: now,
    })

    db.courses.unshift(newCourse)
    db.grades.unshift(newGrade)
    saveDb(db)
    return newCourse
  },

  updateCourse: (id: string, updates: Partial<Omit<Course, 'id' | 'createdAt'>>): Course => {
    const db = loadDb()
    const index = db.courses.findIndex((c) => c.id === id)
    if (index === -1) {
      throw new Error(`Course with ID ${id} not found`)
    }

    const updated: Course = {
      ...db.courses[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    }
    db.courses[index] = updated

    // Đồng bộ lại trọng số và thông tin môn trên dòng điểm để kết quả luôn nhất quán
    db.grades = db.grades.map((g) => {
      if (g.classId !== id) return g
      return toGradeRecord({
        ...g,
        courseName: updated.name,
        courseCode: updated.code,
        credits: updated.credits,
        semester: updated.semester,
        trongSoQt: updated.trongSoQt ?? g.trongSoQt ?? DEFAULT_PROCESS_WEIGHT,
      })
    })

    saveDb(db)
    return updated
  },

  deleteCourse: (id: string): boolean => {
    const db = loadDb()
    const course = db.courses.find((c) => c.id === id && !c.deletedAt)
    if (!course) return false
    // Soft delete: ẩn môn học, giữ bài tập và điểm; chép tên vào điểm để lịch sử vẫn đọc được
    course.deletedAt = new Date().toISOString()
    db.grades = db.grades.map((g) =>
      g.classId === id ? { ...g, courseName: course.name, courseCode: course.code, credits: course.credits } : g,
    )
    saveDb(db)
    return true
  },

  // Assignments CRUD
  getAssignments: (filters?: AssignmentFilters): Assignment[] => {
    const db = loadDb()
    let list = [...db.assignments]

    if (filters?.classId && filters.classId !== 'all') {
      list = list.filter((a) => a.classId === filters.classId)
    }

    if (filters?.status && filters.status !== 'all') {
      list = list.filter((a) => a.status === filters.status)
    }

    if (filters?.priority && filters.priority !== 'all') {
      list = list.filter((a) => a.priority === filters.priority)
    }

    if (filters?.search) {
      const q = filters.search.toLowerCase().trim()
      list = list.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          (a.description && a.description.toLowerCase().includes(q)),
      )
    }

    // Sort by due date ascending
    list.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    return list
  },

  createAssignment: (data: Omit<Assignment, 'id' | 'createdAt'>): Assignment => {
    const db = loadDb()
    const tz = db.reminderSettings.timezone || DEFAULT_TIMEZONE
    const parsedDue = parseDeadlineInput(data.dueDate, tz)
    const newAssignment: Assignment = {
      ...data,
      dueDate: parsedDue ? parsedDue.toISOString() : data.dueDate,
      timezone: tz,
      canEdit: true,
      id: `a-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    }
    db.assignments.unshift(newAssignment)
    saveDb(db)
    return newAssignment
  },

  updateAssignment: (id: string, updates: Partial<Omit<Assignment, 'id' | 'createdAt'>>): Assignment => {
    const db = loadDb()
    const index = db.assignments.findIndex((a) => a.id === id)
    if (index === -1) {
      throw new Error(`Assignment with ID ${id} not found`)
    }
    const tz = db.reminderSettings.timezone || DEFAULT_TIMEZONE
    const nextDue =
      updates.dueDate !== undefined
        ? (parseDeadlineInput(updates.dueDate, tz)?.toISOString() ?? updates.dueDate)
        : db.assignments[index].dueDate
    const updated: Assignment = {
      ...db.assignments[index],
      ...updates,
      dueDate: nextDue,
      timezone: tz,
    }
    db.assignments[index] = updated
    saveDb(db)
    return updated
  },

  updateAssignmentStatus: (
    id: string,
    patch: { status?: AssignmentStatus; priority?: AssignmentPriority; estimatedHours?: number },
  ): Assignment => {
    const db = loadDb()
    const index = db.assignments.findIndex((a) => a.id === id)
    if (index === -1) {
      throw new Error(`Assignment with ID ${id} not found`)
    }
    db.assignments[index] = {
      ...db.assignments[index],
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
      ...(patch.estimatedHours !== undefined ? { estimatedHours: patch.estimatedHours } : {}),
    }
    saveDb(db)
    return db.assignments[index]
  },

  toggleAssignmentStatus: (id: string): Assignment => {
    const db = loadDb()
    const index = db.assignments.findIndex((a) => a.id === id)
    if (index === -1) {
      throw new Error(`Assignment with ID ${id} not found`)
    }
    const current = db.assignments[index]
    const nextStatus = current.status === 'completed' ? 'pending' : 'completed'
    db.assignments[index] = { ...current, status: nextStatus }
    saveDb(db)
    return db.assignments[index]
  },

  deleteAssignment: (id: string): boolean => {
    const db = loadDb()
    const initialLen = db.assignments.length
    db.assignments = db.assignments.filter((a) => a.id !== id)
    saveDb(db)
    return db.assignments.length < initialLen
  },

  // Assignment Groups
  getAssignmentGroups: (mabt: string | number): AssignmentGroup[] => {
    const db = loadDb()
    const num = Number(String(mabt).replace(/\D/g, '')) || 1
    return (db.groups || []).filter((g) => g.mabt === num || String(g.mabt) === String(mabt))
  },

  createAssignmentGroup: (
    mabt: string | number,
    data: { deTai: string; masv?: number },
  ): AssignmentGroup => {
    const db = loadDb()
    const num = Number(String(mabt).replace(/\D/g, '')) || 1
    if (
      data.masv &&
      (db.groups || []).some(
        (g) => (g.mabt === num || String(g.mabt) === String(mabt)) && g.members?.some((m) => m.masv === data.masv),
      )
    ) {
      throw new Error('Bạn đã tham gia một nhóm của bài tập này')
    }
    const nextId = (db.groups || []).length > 0 ? Math.max(...db.groups.map((g) => g.manhom)) + 1 : 1
    const members: GroupMember[] = []
    if (data.masv) {
      members.push({
        masv: data.masv,
        hoten: data.masv === 20210001 ? 'Nguyễn Văn A' : `Sinh viên ${data.masv}`,
        lop: 'CNTT-01',
      })
    }
    const newGroup: AssignmentGroup = {
      manhom: nextId,
      mabt: num,
      deTai: data.deTai,
      members,
      createdAt: new Date().toISOString(),
    }
    db.groups = [...(db.groups || []), newGroup]
    saveDb(db)
    return newGroup
  },

  updateAssignmentGroup: (
    manhom: number,
    data: { deTai: string },
  ): AssignmentGroup => {
    const db = loadDb()
    const index = (db.groups || []).findIndex((g) => g.manhom === manhom)
    if (index === -1) {
      throw new Error(`Group with ID ${manhom} not found`)
    }
    db.groups[index] = { ...db.groups[index], deTai: data.deTai }
    saveDb(db)
    return db.groups[index]
  },

  deleteAssignmentGroup: (manhom: number): boolean => {
    const db = loadDb()
    const initialLen = (db.groups || []).length
    db.groups = (db.groups || []).filter((g) => g.manhom !== manhom)
    saveDb(db)
    return db.groups.length < initialLen
  },

  addAssignmentGroupMember: (
    manhom: number,
    masv: number,
    memberInfo?: Partial<GroupMember>,
  ): boolean => {
    const db = loadDb()
    const group = (db.groups || []).find((g) => g.manhom === manhom)
    if (!group) throw new Error(`Group with ID ${manhom} not found`)
    if ((db.groups || []).some((g) => g.mabt === group.mabt && g.members?.some((m) => m.masv === masv))) {
      throw new Error('Bạn đã tham gia một nhóm của bài tập này')
    }
    if (!group.members) group.members = []
    if (!group.members.some((m) => m.masv === masv)) {
      group.members.push({
        masv,
        hoten: memberInfo?.hoten || (masv === 20210001 ? 'Nguyễn Văn A' : `Sinh viên ${masv}`),
        email: memberInfo?.email || `sv${masv}@sis.hust.edu.vn`,
        lop: memberInfo?.lop || 'CNTT-01',
      })
      saveDb(db)
    }
    return true
  },

  removeAssignmentGroupMember: (manhom: number, masv: number): boolean => {
    const db = loadDb()
    const group = (db.groups || []).find((g) => g.manhom === manhom)
    if (!group || !group.members) return false
    group.members = group.members.filter((m) => m.masv !== masv)
    if (group.members.length === 0) {
      db.groups = db.groups.filter((g) => g.manhom !== manhom)
    }
    saveDb(db)
    return true
  },

  // Grades
  getGrades: (): GradeRecord[] => {
    const db = loadDb()
    return db.grades
  },

  updateGrade: (classId: string, scores: GradeScores): GradeRecord => {
    const db = loadDb()
    const now = new Date().toISOString()
    const index = db.grades.findIndex((g) => g.classId === classId)
    const course = db.courses.find((c) => c.id === classId)
    const existing = db.grades[index]
    const base = existing ?? {
      id: `g-${classId}`,
      classId,
      courseName: course?.name,
      courseCode: course?.code,
      credits: course?.credits,
      semester: course?.semester,
      trongSoQt: course?.trongSoQt ?? DEFAULT_PROCESS_WEIGHT,
      createdAt: now,
    }
    const saved = toGradeRecord({
      ...base,
      trongSoQt: course?.trongSoQt ?? base.trongSoQt ?? DEFAULT_PROCESS_WEIGHT,
      ...scores,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    })
    if (index === -1) db.grades.push(saved)
    else db.grades[index] = saved
    saveDb(db)
    return saved
  },

  deleteGrade: (classId: string): boolean => {
    const db = loadDb()
    const before = db.grades.length
    db.grades = db.grades.filter((g) => g.classId !== classId)
    saveDb(db)
    return db.grades.length < before
  },

  getGpa: (semester?: string): GpaResponse => {
    const db = loadDb()
    const courses = db.courses.filter((c) => !c.deletedAt)
    const items = db.grades.map((g) => {
      const course = courses.find((c) => c.id === g.classId)
      const trongSoQt = course?.trongSoQt ?? g.trongSoQt ?? DEFAULT_PROCESS_WEIGHT
      return {
        mahp: course?.code ?? g.courseCode ?? g.classId,
        hocKy: course?.semester ?? g.semester ?? '',
        credits: course?.credits ?? g.credits ?? 0,
        grade: computeCourseGrade(g.diemQt, g.diemCk, trongSoQt, course?.name ?? g.courseName),
      }
    })
    const inSem = (hocKy: string) => items.filter((i) => evaluationSemester(i.hocKy) === evaluationSemester(hocKy))
    const gradedSemesters = [
      ...new Set(items.filter((i) => i.grade.score10 !== null && i.hocKy).map((i) => evaluationSemester(i.hocKy))),
    ].sort()
    const semesters = gradedSemesters.map((hocKy) => ({
      semester: hocKy,
      ...summarize(inSem(hocKy)),
    }))
    const selected = semester && semester !== 'all' ? evaluationSemester(semester) : (semesters.at(-1)?.semester ?? null)
    const scoped = selected ? inSem(selected) : []
    return {
      semester: selected,
      ...summarize(scoped),
      semesters,
    }
  },

  getCpa: (): CpaResponse => {
    const db = loadDb()
    const courses = db.courses.filter((c) => !c.deletedAt)
    const total = summarize(
      db.grades.map((g) => {
        const course = courses.find((c) => c.id === g.classId)
        return {
          mahp: course?.code ?? g.courseCode ?? g.classId,
          credits: course?.credits ?? g.credits ?? 0,
          grade: computeCourseGrade(g.diemQt, g.diemCk, course?.trongSoQt ?? g.trongSoQt ?? DEFAULT_PROCESS_WEIGHT, course?.name ?? g.courseName),
        }
      }),
    )
    return {
      cpa: total.gpa4,
      gpa10: total.gpa10,
      totalCredits: total.totalCredits,
      totalAccumulatedCredits: total.passedCredits,
      failedCredits: total.failedCredits,
      standing: total.standing,
    }
  },

  // Stats calculation
  getStats: (): StudyStats => {
    const db = loadDb()
    const now = new Date().getTime()
    const threeDaysMs = 3 * 24 * 60 * 60 * 1000

    const courses = db.courses.filter((c) => !c.deletedAt)
    const totalCourses = courses.length
    const activeCourses = courses.filter((c) => c.status === 'active').length
    const totalCredits = courses.reduce((sum, c) => sum + c.credits, 0)
    const completedCredits = courses
      .filter((c) => c.status === 'completed')
      .reduce((sum, c) => sum + c.credits, 0)

    const totalAssignments = db.assignments.length
    const completedAssignments = db.assignments.filter((a) => a.status === 'completed').length
    const pendingAssignments = totalAssignments - completedAssignments

    const urgentDeadlinesCount = db.assignments.filter((a) => {
      if (a.status === 'completed') return false
      const dueTime = new Date(a.dueDate).getTime()
      return dueTime > now && dueTime - now <= threeDaysMs
    }).length

    // CPA theo cùng quy tắc với server
    const cpa = summarize(
      db.grades.map((g) => {
        const course = courses.find((c) => c.id === g.classId)
        return {
          mahp: course?.code ?? g.courseCode ?? g.classId,
          credits: course?.credits ?? g.credits ?? 0,
          grade: computeCourseGrade(g.diemQt, g.diemCk, g.trongSoQt, course?.name ?? g.courseName),
        }
      }),
    )
    const overallGpa10 = cpa.gpa10
    const overallGpa4 = cpa.gpa4

    return {
      totalCourses,
      activeCourses,
      totalCredits,
      completedCredits,
      overallGpa10,
      overallGpa4,
      totalAssignments,
      pendingAssignments,
      completedAssignments,
      urgentDeadlinesCount,
    }
  },

  // Extracurricular Activities CRUD & DRL
  getActivities: (category?: ActivityCategory | 'all', registeredOnly?: boolean): ExtracurricularActivity[] => {
    const db = loadDb()
    let list = [...(db.activities || [])]
    if (category && category !== 'all') {
      list = list.filter((a) => a.category === category)
    }
    if (registeredOnly) {
      list = list.filter((a) => a.registered)
    }
    return list.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  },

  getActivityById: (id: string): ExtracurricularActivity | undefined => {
    const db = loadDb()
    return db.activities?.find((a) => a.id === id)
  },

  toggleActivityRegistration: (id: string): ExtracurricularActivity => {
    const db = loadDb()
    const index = db.activities.findIndex((a) => a.id === id)
    if (index === -1) throw new Error('Không tìm thấy hoạt động ngoại khóa')

    const item = db.activities[index]
    const nextRegistered = !item.registered
    const updated: ExtracurricularActivity = {
      ...item,
      registered: nextRegistered,
      registeredCount: nextRegistered ? item.registeredCount + 1 : Math.max(0, item.registeredCount - 1),
    }

    db.activities[index] = updated

    // Update DRL points dynamically based on registered and attended activities
    const baseDrl = 58
    let totalDrl = baseDrl
    db.activities.forEach((a) => {
      if (a.registered || a.attended) totalDrl += a.drlPoints
    })
    totalDrl = Math.min(100, Math.max(0, totalDrl))
    const rank = totalDrl >= 90 ? 'Xuất sắc' : totalDrl >= 80 ? 'Tốt' : totalDrl >= 65 ? 'Khá' : 'Trung bình'
    db.drlSummary = {
      ...db.drlSummary,
      totalDrl,
      rank,
      nextRankTarget: totalDrl >= 90 ? 100 : 90,
    }

    saveDb(db)
    return updated
  },

  /** Sinh viên tự ghi nhận đã tham gia: phải đã đăng ký và hoạt động đã diễn ra. */
  attendActivity: (id: string): ExtracurricularActivity => {
    const db = loadDb()
    const index = db.activities.findIndex((a) => a.id === id)
    if (index === -1) throw new Error('Không tìm thấy hoạt động ngoại khóa')
    const item = db.activities[index]
    if (!item.registered) throw new Error('Bạn chưa đăng ký hoạt động này')
    if (item.date > new Date().toISOString().slice(0, 10)) throw new Error('Hoạt động chưa diễn ra, chưa thể ghi nhận tham gia')
    const updated = { ...item, attended: true }
    db.activities[index] = updated
    saveDb(db)
    return updated
  },

  getDrlSummary: (): DrlSummary => {
    const db = loadDb()
    return db.drlSummary || INITIAL_DRL_SUMMARY
  },

  // Notifications & Reminder Settings (FR-09, FR-10)
  getReminderSettings: (): ReminderSettings => {
    const db = loadDb()
    return { ...db.reminderSettings }
  },

  updateReminderSettings: (patch: Partial<ReminderSettings>): ReminderSettings => {
    const db = loadDb()
    db.reminderSettings = {
      ...db.reminderSettings,
      ...(patch.remindersEnabled !== undefined ? { remindersEnabled: patch.remindersEnabled } : {}),
      ...(patch.remindOverdue !== undefined ? { remindOverdue: patch.remindOverdue } : {}),
      ...(patch.remindActivities !== undefined ? { remindActivities: patch.remindActivities } : {}),
      ...(patch.timezone !== undefined ? { timezone: resolveTimezone(patch.timezone) } : {}),
      ...(patch.leadHours !== undefined ? { leadHours: [...new Set(patch.leadHours)].sort((a, b) => b - a) } : {}),
      updatedAt: new Date().toISOString(),
    }
    saveDb(db)
    return { ...db.reminderSettings }
  },

  getNotifications: (unreadOnly = false, nowMs = Date.now()): NotificationListResponse => {
    const db = loadDb()
    const settings = db.reminderSettings
    if (settings.remindersEnabled) {
      const sortedAsc = [...settings.leadHours].filter((h) => h > 0).sort((a, b) => a - b)
      const nextId = () =>
        db.notifications.length > 0 ? Math.max(...db.notifications.map((n) => n.matb)) + 1 : 1
      const pushOnce = (entry: Omit<AppNotification, 'matb' | 'daDoc' | 'readAt' | 'createdAt'>) => {
        if (db.notifications.some((n) => n.dedupeKey === entry.dedupeKey)) return
        db.notifications.unshift({
          ...entry,
          matb: nextId(),
          daDoc: false,
          readAt: null,
          createdAt: new Date(nowMs).toISOString(),
        })
      }

      for (const a of db.assignments) {
        if (a.status === 'completed' || !a.dueDate) continue
        const dueMs = new Date(a.dueDate).getTime()
        if (Number.isNaN(dueMs)) continue
        const diffHours = (dueMs - nowMs) / 3600000
        const formatted = formatDeadlineInTimezone(a.dueDate, settings.timezone)
        if (diffHours < 0 && settings.remindOverdue) {
          pushOnce({
            loai: 'deadline_overdue',
            tieuDe: `Quá hạn nộp: ${a.title}`,
            noiDung: `Bài tập đã quá hạn nộp (${formatted} • ${settings.timezone}).`,
            mabt: Number(a.id) || null,
            mahd: null,
            dedupeKey: `bt:${a.id}:overdue`,
          })
        } else if (diffHours >= 0 && sortedAsc.length > 0) {
          const lead = sortedAsc.find((h) => diffHours <= h)
          if (lead !== undefined) {
            pushOnce({
              loai: 'deadline_upcoming',
              tieuDe: `Sắp đến hạn (${lead}h): ${a.title}`,
              noiDung: `Hạn nộp lúc ${formatted} (${settings.timezone}).`,
              mabt: Number(a.id) || null,
              mahd: null,
              dedupeKey: `bt:${a.id}:${lead}h`,
            })
          }
        }
      }

      if (settings.remindActivities && sortedAsc.length > 0) {
        for (const act of db.activities) {
          if (!act.registered || act.attended) continue
          const hhmm = /(\d{1,2}):(\d{2})/.exec(act.time || '')
          const start = parseDeadlineInput(
            `${act.date}T${hhmm ? hhmm[1].padStart(2, '0') : '08'}:${hhmm ? hhmm[2] : '00'}`,
            DEFAULT_TIMEZONE,
          )
          if (!start) continue
          const diffHours = (start.getTime() - nowMs) / 3600000
          if (diffHours < 0) continue
          const lead = sortedAsc.find((h) => diffHours <= h)
          if (lead !== undefined) {
            pushOnce({
              loai: 'activity_upcoming',
              tieuDe: `Hoạt động sắp diễn ra: ${act.title}`,
              noiDung: `Diễn ra lúc ${formatDeadlineInTimezone(start, settings.timezone)} tại ${act.location}.`,
              mabt: null,
              mahd: act.id,
              dedupeKey: `hd:${act.id}:${lead}h`,
            })
          }
        }
      }
      saveDb(db)
    }

    const unreadCount = db.notifications.filter((n) => !n.daDoc).length
    const items = unreadOnly ? db.notifications.filter((n) => !n.daDoc) : [...db.notifications]
    return { items, unreadCount }
  },

  markNotificationRead: (matb: number): AppNotification => {
    const db = loadDb()
    const found = db.notifications.find((n) => n.matb === matb)
    if (!found) throw new Error('Không tìm thấy thông báo')
    found.daDoc = true
    found.readAt = new Date().toISOString()
    saveDb(db)
    return { ...found }
  },

  markAllNotificationsRead: (): { updatedCount: number } => {
    const db = loadDb()
    let updatedCount = 0
    const nowIso = new Date().toISOString()
    for (const n of db.notifications) {
      if (!n.daDoc) {
        n.daDoc = true
        n.readAt = nowIso
        updatedCount++
      }
    }
    saveDb(db)
    return { updatedCount }
  },

  // Student Profile (GET / PUT /students/me parity)
  getProfile: (): StudentProfile => {
    const db = loadDb()
    const cpaSummary = mockDb.getCpa()
    return {
      ...db.profile,
      cpa: cpaSummary.cpa,
      gpa10: cpaSummary.gpa10,
      totalCredits: cpaSummary.totalCredits,
      totalAccumulatedCredits: cpaSummary.totalAccumulatedCredits,
      failedCredits: cpaSummary.failedCredits,
      standing: cpaSummary.standing,
    }
  },

  updateProfile: (updates: StudentProfileUpdate): StudentProfile => {
    const db = loadDb()
    const next = { ...db.profile }

    if (updates.hoten !== undefined) {
      const hoten = updates.hoten.trim()
      if (!hoten) throw new Error('Họ và tên không được để trống')
      next.hoten = hoten
    }
    if (updates.ngaySinh !== undefined) {
      const dob = updates.ngaySinh?.trim() || null
      if (dob && (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || new Date(dob).getTime() > Date.now())) {
        throw new Error('Ngày sinh không hợp lệ hoặc vượt quá ngày hiện tại')
      }
      next.ngaySinh = dob
    }
    if (updates.gioiTinh !== undefined) next.gioiTinh = updates.gioiTinh?.trim() ?? ''
    if (updates.email !== undefined) {
      const email = updates.email?.trim() ?? ''
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('Địa chỉ email không đúng định dạng')
      }
      next.email = email
    }
    if (updates.khoa !== undefined) {
      if (updates.khoa === null) {
        next.khoa = null
      } else if (!Number.isInteger(updates.khoa) || updates.khoa < 1 || updates.khoa > 150) {
        throw new Error('Khóa phải là số nguyên từ 1 đến 150')
      } else {
        next.khoa = updates.khoa
      }
    }
    if (updates.lop !== undefined) next.lop = updates.lop?.trim() ?? ''
    if (updates.chuongTrinh !== undefined) next.chuongTrinh = updates.chuongTrinh?.trim() ?? ''
    if (updates.truong !== undefined) next.truong = updates.truong?.trim() ?? ''
    if (updates.trangThai !== undefined) next.trangThai = updates.trangThai?.trim() || 'Đang học'

    db.profile = next
    saveDb(db)
    return mockDb.getProfile()
  },
}
