/**
 * Lớp hiển thị & mô phỏng điểm của frontend (FR-06).
 * Mọi công thức nằm ở backend/src/shared/grading.ts, dùng chung với server (NFR-03).
 */
import {
  academicStanding,
  computeCourseGrade,
  evaluationSemester,
  summarize,
  DEFAULT_PROCESS_WEIGHT,
  type Attempt,
} from '../../../backend/src/shared/grading'
import type {
  Course,
  GradeRecord,
  GradeOverride,
  CustomSimulatedCourse,
  SimulationRow,
  SimulationImpactResult,
} from '@/types/student'

export {
  GRADE_SCALE,
  FAIL_COMPONENT_BELOW,
  SCORE_STEP,
  DEFAULT_PROCESS_WEIGHT,
  computeCourseGrade,
  defaultProcessWeight,
  failComponentBelow,
  isThesisCourse,
  processWeightError,
  evaluationSemester,
  isValidScore,
  requiredFinalScore,
  summarize,
} from '../../../backend/src/shared/grading'

const NO_STANDING = 'Chưa có dữ liệu'

export const getAcademicStanding = (gpa4: number): { text: string; color: string } => {
  const text = academicStanding(gpa4)
  const color =
    gpa4 >= 3.6
      ? 'text-emerald-600 dark:text-emerald-400'
      : gpa4 >= 3.2
      ? 'text-blue-600 dark:text-blue-400'
      : gpa4 >= 2.5
      ? 'text-amber-600 dark:text-amber-400'
      : gpa4 >= 2
      ? 'text-orange-600 dark:text-orange-400'
      : 'text-rose-600 dark:text-rose-400'
  return { text, color }
}

type GradeInput = Omit<GradeRecord, 'overallScore' | 'gpaScore' | 'letterGrade'>

/** Ghép kết quả học phần vào một dòng điểm (mock; chế độ backend dùng số của server). */
export const toGradeRecord = (input: GradeInput): GradeRecord => {
  const grade = computeCourseGrade(input.diemQt, input.diemCk, input.trongSoQt, input.courseName)
  return { ...input, overallScore: grade.score10, gpaScore: grade.gpa4, letterGrade: grade.letter }
}

const buildRow = (
  base: { key: string; classId: string; code: string; name: string; semester: string; credits: number },
  grade: GradeRecord | undefined,
  override: GradeOverride | undefined,
  weight: number,
): SimulationRow => {
  const originalDiemQt = grade?.diemQt ?? null
  const originalDiemCk = grade?.diemCk ?? null
  const originalTrongSoQt = grade?.trongSoQt ?? weight
  const original = computeCourseGrade(originalDiemQt, originalDiemCk, originalTrongSoQt, base.name)

  // undefined = chưa thử gì, null = đã xóa trống ô điểm
  const simDiemQt = override?.diemQt !== undefined ? override.diemQt : originalDiemQt
  const simDiemCk = override?.diemCk !== undefined ? override.diemCk : originalDiemCk
  const simTrongSoQt = override?.trongSoQt ?? originalTrongSoQt
  const credits = override?.credits !== undefined ? Math.max(1, Math.round(override.credits)) : base.credits
  const sim = computeCourseGrade(simDiemQt, simDiemCk, simTrongSoQt, base.name)

  return {
    ...base,
    credits,
    included: override?.included ?? true,
    isCustom: false,
    isModified:
      simDiemQt !== originalDiemQt ||
      simDiemCk !== originalDiemCk ||
      simTrongSoQt !== originalTrongSoQt ||
      credits !== base.credits ||
      override?.included === false,
    hasRealGrade: original.score10 !== null,
    originalDiemQt,
    originalDiemCk,
    originalTrongSoQt,
    originalOverall10: original.score10,
    originalGpa4: original.gpa4,
    originalLetter: original.letter,
    simDiemQt,
    simDiemCk,
    simTrongSoQt,
    simOverall10: sim.score10,
    simGpa4: sim.gpa4,
    simLetter: sim.letter,
  }
}

/**
 * FR-06: Xây dựng danh sách dòng mô phỏng (thuần hàm - không làm thay đổi dữ liệu gốc)
 */
export const buildSimulationRows = (
  courses: Course[],
  grades: GradeRecord[],
  overrides: Record<string, GradeOverride>,
  customCourses: CustomSimulatedCourse[] = [],
): SimulationRow[] => {
  const courseIds = new Set(courses.map((c) => c.id))
  const used = new Set<GradeRecord>()

  const rows = courses.map((course) => {
    // Khớp theo lớp trước; theo mã học phần chỉ khi dòng điểm không thuộc lớp nào khác
    const grade =
      grades.find((g) => g.classId === course.id) ??
      grades.find(
        (g) => !used.has(g) && !courseIds.has(g.classId) && g.courseCode?.toLowerCase() === course.code.toLowerCase(),
      )
    if (grade) used.add(grade)
    return buildRow(
      {
        key: course.id,
        classId: course.id,
        code: course.code,
        name: course.name,
        semester: course.semester || grade?.semester || '',
        credits: course.credits,
      },
      grade,
      overrides[course.id],
      course.trongSoQt ?? DEFAULT_PROCESS_WEIGHT,
    )
  })

  // Dòng điểm của lớp không còn trong danh sách lớp (đã hủy đăng ký, lớp đã đóng)
  for (const grade of grades) {
    if (used.has(grade)) continue
    const key = grade.classId || grade.id
    rows.push(
      buildRow(
        {
          key,
          classId: grade.classId,
          code: grade.courseCode || key,
          name: grade.courseName || `Học phần ${grade.courseCode || grade.classId}`,
          semester: grade.semester || '',
          credits: grade.credits ?? 3,
        },
        grade,
        overrides[key],
        grade.trongSoQt,
      ),
    )
  }

  // Môn giả định do sinh viên tự thêm; trùng mã học phần nghĩa là học cải thiện
  for (const custom of customCourses) {
    const sim = computeCourseGrade(custom.diemQt, custom.diemCk, custom.trongSoQt, custom.name)
    rows.push({
      key: custom.id,
      classId: custom.id,
      code: custom.code,
      name: custom.name,
      semester: custom.semester,
      credits: Math.max(1, Math.round(custom.credits || 3)),
      included: custom.included,
      isCustom: true,
      isModified: true,
      hasRealGrade: false,
      originalDiemQt: null,
      originalDiemCk: null,
      originalTrongSoQt: custom.trongSoQt,
      originalOverall10: null,
      originalGpa4: null,
      originalLetter: '—',
      simDiemQt: custom.diemQt,
      simDiemCk: custom.diemCk,
      simTrongSoQt: custom.trongSoQt,
      simOverall10: sim.score10,
      simGpa4: sim.gpa4,
      simLetter: sim.letter,
    })
  }

  return rows
}

const actualAttempt = (row: SimulationRow): Attempt => ({
  mahp: row.code,
  credits: row.credits,
  grade: computeCourseGrade(row.originalDiemQt, row.originalDiemCk, row.originalTrongSoQt, row.name),
})

const simulatedAttempt = (row: SimulationRow): Attempt => ({
  mahp: row.code,
  credits: row.credits,
  grade: computeCourseGrade(row.simDiemQt, row.simDiemCk, row.simTrongSoQt, row.name),
})

/**
 * FR-06: Đối chiếu GPA học kỳ và CPA tích lũy giữa Thực tế và Giả định
 */
export const calculateSimulationImpact = (
  rows: SimulationRow[],
  selectedSemester: string | 'all' = 'all',
): SimulationImpactResult => {
  const delta = (a: number, b: number) => Math.round((a - b) * 100) / 100
  const inSemester = (row: SimulationRow) =>
    selectedSemester === 'all' || evaluationSemester(row.semester) === evaluationSemester(selectedSemester)

  const actualRows = rows.filter((r) => !r.isCustom)
  const simulatedRows = rows.filter((r) => r.included)

  const actualGpa = summarize(actualRows.filter(inSemester).map(actualAttempt))
  const simulatedGpa = summarize(simulatedRows.filter(inSemester).map(simulatedAttempt))
  const actualCpa = summarize(actualRows.map(actualAttempt))
  const simulatedCpa = summarize(simulatedRows.map(simulatedAttempt))

  return {
    semesterLabel: selectedSemester === 'all' ? 'Tất cả học kỳ' : selectedSemester,
    actualGpa4: actualGpa.gpa4,
    simulatedGpa4: simulatedGpa.gpa4,
    deltaGpa4: delta(simulatedGpa.gpa4, actualGpa.gpa4),
    actualGpa10: actualGpa.gpa10,
    simulatedGpa10: simulatedGpa.gpa10,
    deltaGpa10: delta(simulatedGpa.gpa10, actualGpa.gpa10),
    actualSemesterCredits: actualGpa.totalCredits,
    simulatedSemesterCredits: simulatedGpa.totalCredits,
    actualCpa4: actualCpa.gpa4,
    simulatedCpa4: simulatedCpa.gpa4,
    deltaCpa4: delta(simulatedCpa.gpa4, actualCpa.gpa4),
    actualCpa10: actualCpa.gpa10,
    simulatedCpa10: simulatedCpa.gpa10,
    deltaCpa10: delta(simulatedCpa.gpa10, actualCpa.gpa10),
    actualPassedCredits: actualCpa.passedCredits,
    simulatedPassedCredits: simulatedCpa.passedCredits,
    deltaPassedCredits: simulatedCpa.passedCredits - actualCpa.passedCredits,
    actualTotalCredits: actualCpa.totalCredits,
    simulatedTotalCredits: simulatedCpa.totalCredits,
    actualStanding: actualCpa.standing ?? NO_STANDING,
    simulatedStanding: simulatedCpa.standing ?? NO_STANDING,
    modifiedCount: rows.filter((r) => r.isModified || r.isCustom).length,
    failedSimulatedCount: simulatedRows.filter((r) => r.simLetter === 'F').length,
  }
}
