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
  instructor: string
  credits: number
  semester: string // e.g., "HK2 2025-2026"
  status: CourseStatus
  schedule: CourseSchedule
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
  title: string
  description?: string
  dueDate: string // ISO string "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm"
  priority: AssignmentPriority
  status: AssignmentStatus
  estimatedHours?: number
  createdAt: string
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
  // Chuẩn ĐHBK Hà Nội / ERD (Guardrail 3)
  diemQt?: number          // Điểm quá trình
  diemCk?: number          // Điểm cuối kỳ
  trongSoQt?: number       // Trọng số quá trình (mặc định 0.40)
  // Các điểm chi tiết / tương thích ngược UI
  attendanceScore: number  // Chuyên cần (10%)
  midtermScore: number     // Giữa kỳ (20% - 30%)
  practicalScore: number   // Thực hành / Bài tập lớn (20%)
  finalExamScore: number   // Cuối kỳ (40% - 50%)
  overallScore: number     // Điểm tổng kết hệ 10
  gpaScore: number         // Điểm hệ 4
  letterGrade: string      // A+, A, B+, B, C, D, F
}

// FR-06: Kiểu dữ liệu mô phỏng điểm giả định
export interface GradeOverride {
  diemQt?: number
  diemCk?: number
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
  diemQt: number
  diemCk: number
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
  originalDiemQt: number
  originalDiemCk: number
  originalTrongSoQt: number
  originalOverall10: number
  originalGpa4: number
  originalLetter: string
  // Điểm giả định đang thử nghiệm
  simDiemQt: number
  simDiemCk: number
  simTrongSoQt: number
  simOverall10: number
  simGpa4: number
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
  totalDrl: number
  projectedDrl?: number
  nextRankName?: string | null
  rank: 'Xuất sắc' | 'Tốt' | 'Khá' | 'Trung bình' | 'Yếu' | 'Kém'
  nextRankTarget: number
  criteriaBreakdown: DrlCriteriaScore[]
}
