import type { SessionInput } from '@/lib/schedule'

export type CourseStatus = 'active' | 'upcoming' | 'completed'

export type DayOfWeek = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday'

export interface CourseSchedule {
  dayOfWeek: DayOfWeek
  timeSlot: string // e.g., "07:30 - 09:50" or "13:30 - 15:50"
  room: string     // e.g., "B1.04", "C302", "Lab 4"
  startPeriod?: number
  endPeriod?: number
  weeks?: number[]
}

/** Một môn trên giao diện: là LỚP (id = malh) khi xem lớp của mình, là HỌC PHẦN (id = mahp) trong danh mục. */
export interface Course {
  id: string
  mahp?: string       // mã học phần
  malh?: number       // mã lớp học cụ thể; không có ở mục danh mục
  classCode?: string  // malop trên thời khóa biểu
  deletedAt?: string  // soft delete ở chế độ mock
  code: string
  name: string
  credits: number
  semester: string // e.g., "HK2 2025-2026"
  status: CourseStatus
  schedule: CourseSchedule
  /** Buổi học thật của lớp (chế độ backend); `schedule` chỉ còn dùng cho mock */
  sessions?: CourseSchedule[]
  /** Các buổi học ở dạng sửa được; khi gửi lên, bỏ trống nghĩa là giữ nguyên lịch cũ */
  lichHoc?: SessionInput[]
  /** lop_hoc.trongso_qt */
  trongSoQt?: number
  /** Lớp / học phần có sinh viên khác nên sinh viên chỉ được xem thông tin chung */
  isSharedClass?: boolean
  isSharedCourse?: boolean
  colorTag?: string // Hex or color name for UI badges
  description?: string
  departmentCode?: string
  classType?: string
  maxStudents?: number
  registeredStudents?: number
  tuitionCredits?: number
  isCompulsory?: boolean
  allocation?: string
  createdAt: string
  updatedAt: string
}

export type AssignmentPriority = 'low' | 'medium' | 'high'
export type AssignmentStatus = 'pending' | 'in_progress' | 'completed'

export interface Assignment {
  id: string
  classId: string // lớp học: malh (dữ liệu API) — không phải mã học phần
  courseCode?: string | null
  courseName?: string | null
  classCode?: string | null
  title: string
  description?: string
  dueDate: string // ISO 8601 UTC string (hoặc chuỗi rỗng nếu chưa đặt hạn)
  timezone?: string
  priority: AssignmentPriority
  status: AssignmentStatus
  estimatedHours?: number
  isOverdue?: boolean
  isUrgent?: boolean
  canEdit?: boolean
  nguoiTao?: number | null
  createdAt: string
}

export type NotificationKind = 'deadline_upcoming' | 'deadline_overdue' | 'activity_upcoming'

export interface AppNotification {
  matb: number
  matk?: number
  loai: NotificationKind
  tieuDe: string
  noiDung: string
  mabt: number | null
  mahd: string | null
  dedupeKey: string
  daDoc: boolean
  readAt: string | null
  createdAt: string
}

export interface NotificationListResponse {
  items: AppNotification[]
  unreadCount: number
}

export interface ReminderSettings {
  matk?: number
  remindersEnabled: boolean
  leadHours: number[]
  remindOverdue: boolean
  remindActivities: boolean
  timezone: string
  updatedAt?: string
}

export interface StudentProfile {
  masv: number
  matk?: number
  username: string
  hoten: string
  ngaySinh: string | null // YYYY-MM-DD
  gioiTinh: string
  email: string
  khoa: number | null
  lop: string
  chuongTrinh: string
  truong: string
  trangThai: string
  cpa: number
  gpa10: number
  totalCredits: number
  totalAccumulatedCredits: number
  failedCredits: number
  standing: string | null
}

export interface StudentProfileUpdate {
  hoten?: string
  ngaySinh?: string | null
  gioiTinh?: string | null
  email?: string | null
  khoa?: number | null
  lop?: string | null
  chuongTrinh?: string | null
  truong?: string | null
  trangThai?: string | null
}

export interface GroupMember {
  masv: number
  hoten: string
  email?: string | null
  lop?: string | null
}

export interface AssignmentGroup {
  manhom: number
  mabt: number
  deTai: string
  members?: GroupMember[]
  createdAt?: string
}

export interface GradeRecord {
  id: string
  classId: string
  courseName?: string
  courseCode?: string
  credits?: number
  semester?: string
  // Hai đầu điểm đúng theo bảng `diem`; null = chưa có
  diemQt: number | null
  diemCk: number | null
  trongSoQt: number // lop_hoc.trongso_qt
  // Kết quả học phần; null khi còn thiếu đầu điểm (điểm chữ "X")
  overallScore: number | null
  gpaScore: number | null
  letterGrade: string
  createdAt?: string
  updatedAt?: string
}

export interface GpaSemesterItem {
  semester: string
  gpa4: number
  gpa10: number
  totalCredits: number
  passedCredits: number
  failedCredits: number
  standing: string | null
}

export interface GpaResponse {
  semester: string | null
  gpa4: number
  gpa10: number
  totalCredits: number
  passedCredits: number
  failedCredits: number
  standing: string | null
  semesters: GpaSemesterItem[]
}

export interface CpaResponse {
  masv?: number
  cpa: number
  gpa10: number
  totalCredits: number
  totalAccumulatedCredits: number
  failedCredits: number
  standing: string | null
}

/** Dữ liệu ghi điểm: đúng hai cột của bảng `diem`. */
export interface GradeScores {
  diemQt: number | null
  diemCk: number | null
}

// FR-06: Kiểu dữ liệu mô phỏng điểm giả định
export interface GradeOverride {
  diemQt?: number | null
  diemCk?: number | null
  trongSoQt?: number
  credits?: number
  included?: boolean
}

export interface CustomSimulatedCourse {
  id: string
  code: string
  name: string
  semester: string
  credits: number
  trongSoQt: number
  diemQt: number | null
  diemCk: number | null
  included: boolean
}

export interface SimulationRow {
  key: string
  classId: string
  code: string
  name: string
  semester: string
  credits: number
  included: boolean
  isCustom: boolean
  isModified: boolean
  hasRealGrade: boolean
  // Điểm thực tế gốc
  originalDiemQt: number | null
  originalDiemCk: number | null
  originalTrongSoQt: number
  originalOverall10: number | null
  originalGpa4: number | null
  originalLetter: string
  // Điểm giả định đang thử nghiệm
  simDiemQt: number | null
  simDiemCk: number | null
  simTrongSoQt: number
  simOverall10: number | null
  simGpa4: number | null
  simLetter: string
}

export interface SimulationImpactResult {
  semesterLabel: string
  // Tác động GPA theo kỳ đang chọn
  actualGpa4: number
  simulatedGpa4: number
  deltaGpa4: number
  actualGpa10: number
  simulatedGpa10: number
  deltaGpa10: number
  actualSemesterCredits: number
  simulatedSemesterCredits: number
  // Tác động CPA tích lũy toàn khóa
  actualCpa4: number
  simulatedCpa4: number
  deltaCpa4: number
  actualCpa10: number
  simulatedCpa10: number
  deltaCpa10: number
  actualPassedCredits: number
  simulatedPassedCredits: number
  deltaPassedCredits: number
  actualTotalCredits: number
  simulatedTotalCredits: number
  actualStanding: string
  simulatedStanding: string
  modifiedCount: number
  failedSimulatedCount: number
}

export interface CourseFilters {
  /** `catalog` = danh mục học phần (quản trị); mặc định là lớp của tôi. */
  scope?: 'catalog'
  search?: string
  status?: CourseStatus | 'all'
  semester?: string
}

export interface AssignmentFilters {
  classId?: string | 'all'
  status?: AssignmentStatus | 'all'
  priority?: AssignmentPriority | 'all'
  search?: string
}

export interface StudyStats {
  totalCourses: number
  activeCourses: number
  totalCredits: number
  completedCredits: number
  overallGpa10: number
  overallGpa4: number
  totalAssignments: number
  pendingAssignments: number
  completedAssignments: number
  urgentDeadlinesCount: number // Hạn nộp trong vòng 3 ngày tới
}

export type ActivityCategory =
  | 'academic'     // Học thuật, NCKH, Hackathon
  | 'volunteer'    // Tình nguyện, Hiến máu
  | 'career'       // Ngày hội việc làm, Tuyển dụng, Doanh nghiệp
  | 'sports_arts'  // Văn nghệ, Thể thao, Giải đấu
  | 'community'    // Hoạt động Đoàn, Hội, Cộng đồng

export interface ExtracurricularActivity {
  id: string
  title: string
  organizer: string
  category: ActivityCategory
  drlPoints: number
  drlCriterion: string // e.g. "Tiêu chí 3: Hoạt động phong trào"
  date: string        // YYYY-MM-DD
  time: string        // e.g. "08:00 - 11:30"
  location: string    // e.g. "Hội trường C2", "Thư viện Tạ Quang Bửu"
  registered: boolean
  attended: boolean
  maxParticipants?: number
  registeredCount: number
  description: string
  imageUrl?: string
  tags?: string[]
  gain?: number       // Điểm tổng tăng thêm nếu đăng ký (backend tính)
}

export interface DrlRuleStatus {
  id: number
  name: string
  maxPoints: number
  status: 'earned' | 'planned' | 'missing'
  groupId?: number
  groupName?: string
  groupMaxPoints?: number
}

export interface DrlCriteriaScore {
  criterionId: number
  name: string
  maxScore: number
  currentScore: number
  projectedScore?: number
  rules?: DrlRuleStatus[]
}

export interface DrlSummary {
  /** Mã học kỳ (vd "20261"); không có khi điểm đang tính gộp */
  semester?: string
  ranks?: { name: string; min: number }[]
  totalDrl: number
  projectedDrl?: number
  nextRankName?: string | null
  rank: 'Xuất sắc' | 'Tốt' | 'Khá' | 'Trung bình' | 'Yếu' | 'Kém'
  nextRankTarget: number
  criteriaBreakdown: DrlCriteriaScore[]
}
