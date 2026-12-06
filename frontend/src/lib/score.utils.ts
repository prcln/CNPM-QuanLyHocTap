/**
 * CNPM - QLHT - Grade Utilities
 * Adheres to HUST standard grading rules and Guardrail 3 (trongso_qt & diem_ck).
 */

import type {
  Course,
  GradeRecord,
  GradeOverride,
  CustomSimulatedCourse,
  SimulationRow,
  SimulationImpactResult,
} from '@/types/student'

export interface HustGradeResult {
  diemHpSo: number       // Điểm học phần thang 10 (làm tròn 1 chữ số thập phân)
  diemHp4: number        // Điểm học phần thang 4 (GPA)
  diemChu: string        // Điểm chữ (A+, A, B+, B, C+, C, D+, D, F)
  overallScore: number   // Alias for diemHpSo (for UI compatibility)
  gpaScore: number       // Alias for diemHp4 (for UI compatibility)
  letterGrade: string    // Alias for diemChu (for UI compatibility)
}

export const HUST_LETTER_TARGETS = [
  { letter: 'A+', min10: 9.0, gpa4: 4.0 },
  { letter: 'A', min10: 8.5, gpa4: 3.7 },
  { letter: 'B+', min10: 8.0, gpa4: 3.5 },
  { letter: 'B', min10: 7.0, gpa4: 3.0 },
  { letter: 'C+', min10: 6.5, gpa4: 2.5 },
  { letter: 'C', min10: 5.5, gpa4: 2.0 },
  { letter: 'D+', min10: 5.0, gpa4: 1.5 },
  { letter: 'D', min10: 4.0, gpa4: 1.0 },
] as const

export const getAcademicStanding = (gpa4: number): { text: string; color: string } => {
  if (gpa4 >= 3.6) return { text: 'Xuất sắc', color: 'text-emerald-600 dark:text-emerald-400' }
  if (gpa4 >= 3.2) return { text: 'Giỏi', color: 'text-blue-600 dark:text-blue-400' }
  if (gpa4 >= 2.5) return { text: 'Khá', color: 'text-amber-600 dark:text-amber-400' }
  if (gpa4 >= 2.0) return { text: 'Trung bình', color: 'text-orange-600 dark:text-orange-400' }
  return { text: 'Yếu / Cần cải thiện', color: 'text-rose-600 dark:text-rose-400' }
}

/**
 * Tính điểm học phần theo chuẩn quy chế đào tạo tín chỉ ĐHBK Hà Nội (HUST):
 * Điểm HP = Điểm Quá Trình * Trọng số QT + Điểm Cuối Kỳ * (1 - Trọng số QT)
 * 
 * @param diemQt Điểm quá trình (hệ 10)
 * @param diemCk Điểm thi cuối kỳ (hệ 10)
 * @param trongSoQt Trọng số quá trình (mặc định 0.40, lấy từ lop_hoc.trongso_qt)
 */
export const calculateHustGrade = (
  diemQt: number,
  diemCk: number,
  trongSoQt = 0.40,
): HustGradeResult => {
  const safeQt = Math.max(0, Math.min(10, Number(diemQt) || 0))
  const safeCk = Math.max(0, Math.min(10, Number(diemCk) || 0))
  const safeWeight = Math.max(0, Math.min(1, Number(trongSoQt ?? 0.40)))
  const weightCk = Math.round((1 - safeWeight) * 100) / 100

  // Công thức chuẩn: QT * w + CK * (1 - w)
  const rawScore = safeQt * safeWeight + safeCk * weightCk
  const diemHpSo = Math.round(rawScore * 10) / 10

  let diemChu = 'F'
  let diemHp4 = 0.0

  // Điều kiện qua môn: Điểm cuối kỳ không được liệt (< 3.0) và điểm tổng kết >= 4.0
  if (safeCk < 3.0) {
    diemChu = 'F'
    diemHp4 = 0.0
  } else if (diemHpSo >= 9.0) {
    diemChu = 'A+'
    diemHp4 = 4.0
  } else if (diemHpSo >= 8.5) {
    diemChu = 'A'
    diemHp4 = 3.7
  } else if (diemHpSo >= 8.0) {
    diemChu = 'B+'
    diemHp4 = 3.5
  } else if (diemHpSo >= 7.0) {
    diemChu = 'B'
    diemHp4 = 3.0
  } else if (diemHpSo >= 6.5) {
    diemChu = 'C+'
    diemHp4 = 2.5
  } else if (diemHpSo >= 5.5) {
    diemChu = 'C'
    diemHp4 = 2.0
  } else if (diemHpSo >= 5.0) {
    diemChu = 'D+'
    diemHp4 = 1.5
  } else if (diemHpSo >= 4.0) {
    diemChu = 'D'
    diemHp4 = 1.0
  } else {
    diemChu = 'F'
    diemHp4 = 0.0
  }

  return {
    diemHpSo,
    diemHp4,
    diemChu,
    overallScore: diemHpSo,
    gpaScore: diemHp4,
    letterGrade: diemChu,
  }
}

/**
 * Hàm tương thích ngược với UI và mockDb cũ.
 * Chuyển đổi 3 đầu điểm thành phần thành Điểm Quá Trình (diemQt), sau đó tính cùng Final Exam.
 */
export const calculateGradeDetail = (
  attendance: number,
  midterm: number,
  practical: number,
  finalExam: number,
  trongSoQt = 0.40,
): { overallScore: number; gpaScore: number; letterGrade: string; diemQt: number; diemCk: number } => {
  // Điểm quá trình = Chuyên cần (20%) + Giữa kỳ (40%) + Bài tập/Thực hành (40%)
  const safeAtt = Math.max(0, Math.min(10, Number(attendance) || 0))
  const safeMid = Math.max(0, Math.min(10, Number(midterm) || 0))
  const safePrac = Math.max(0, Math.min(10, Number(practical) || 0))
  const safeCk = Math.max(0, Math.min(10, Number(finalExam) || 0))

  const diemQt = Math.round((safeAtt * 0.2 + safeMid * 0.4 + safePrac * 0.4) * 10) / 10
  const result = calculateHustGrade(diemQt, safeCk, trongSoQt)

  return {
    overallScore: result.diemHpSo,
    gpaScore: result.diemHp4,
    letterGrade: result.diemChu,
    diemQt,
    diemCk: safeCk,
  }
}

/**
 * FR-06: Tìm điểm thi cuối kỳ tối thiểu (làm tròn 0.1, >= 3.0) cần đạt để đạt mức điểm chữ mục tiêu
 * dựa trên điểm quá trình hiện có và trọng số quá trình (trongso_qt).
 */
export const calculateRequiredFinalScore = (
  diemQt: number,
  targetLetter: string,
  trongSoQt = 0.40,
): { achievable: boolean; requiredCk: number | null; targetGpa4: number } => {
  const target = HUST_LETTER_TARGETS.find((t) => t.letter === targetLetter)
  if (!target) {
    return { achievable: true, requiredCk: 0, targetGpa4: 0 }
  }

  for (let step = 30; step <= 100; step++) {
    const candidateCk = step / 10
    const calc = calculateHustGrade(diemQt, candidateCk, trongSoQt)
    if (calc.diemHp4 >= target.gpa4) {
      return {
        achievable: true,
        requiredCk: candidateCk,
        targetGpa4: target.gpa4,
      }
    }
  }

  return {
    achievable: false,
    requiredCk: null,
    targetGpa4: target.gpa4,
  }
}

/**
 * Suy ra điểm quá trình & cuối kỳ chuẩn từ bản ghi GradeRecord (hỗ trợ cả dữ liệu ERD mới lẫn mockData cũ)
 */
export const extractQtAndCkFromGrade = (
  grade?: GradeRecord | null,
): { diemQt: number; diemCk: number; trongSoQt: number; hasRealGrade: boolean } => {
  if (!grade) {
    return { diemQt: 0, diemCk: 0, trongSoQt: 0.4, hasRealGrade: false }
  }

  const trongSoQt = grade.trongSoQt ?? 0.4
  const diemQt =
    grade.diemQt !== undefined
      ? Number(grade.diemQt)
      : Math.round(
          ((Number(grade.attendanceScore) || 0) * 0.2 +
            (Number(grade.midtermScore) || 0) * 0.4 +
            (Number(grade.practicalScore) || 0) * 0.4) *
            10,
        ) / 10
  const diemCk =
    grade.diemCk !== undefined ? Number(grade.diemCk) : Number(grade.finalExamScore) || 0

  const hasRealGrade = grade.overallScore > 0 || diemQt > 0 || diemCk > 0

  return {
    diemQt: Math.max(0, Math.min(10, diemQt)),
    diemCk: Math.max(0, Math.min(10, diemCk)),
    trongSoQt: Math.max(0, Math.min(1, trongSoQt)),
    hasRealGrade,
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
  const rows: SimulationRow[] = []
  const matchedGradeIds = new Set<string>()

  for (const course of courses) {
    const grade = grades.find(
      (g) =>
        g.courseId === course.id ||
        g.courseId === course.code ||
        g.id === `g-${course.id}` ||
        (g.courseCode && g.courseCode.toLowerCase() === course.code.toLowerCase()),
    )
    if (grade) {
      matchedGradeIds.add(grade.id)
    }

    const { diemQt, diemCk, trongSoQt, hasRealGrade } = extractQtAndCkFromGrade(grade)
    const fallbackCalc = calculateHustGrade(diemQt, diemCk, trongSoQt)
    const originalOverall10 = grade ? grade.overallScore : fallbackCalc.diemHpSo
    const originalGpa4 = grade ? grade.gpaScore : fallbackCalc.diemHp4
    const originalLetter = grade ? grade.letterGrade : fallbackCalc.diemChu

    const key = course.id
    const ov = overrides[key]
    const included = ov?.included ?? true
    const simCredits = ov?.credits !== undefined ? Math.max(1, Math.round(ov.credits)) : course.credits
    const simTrongSoQt = ov?.trongSoQt !== undefined ? ov.trongSoQt : trongSoQt
    const simDiemQt = ov?.diemQt !== undefined ? ov.diemQt : diemQt
    const simDiemCk = ov?.diemCk !== undefined ? ov.diemCk : diemCk

    const scoreChanged =
      (ov?.diemQt !== undefined && ov.diemQt !== diemQt) ||
      (ov?.diemCk !== undefined && ov.diemCk !== diemCk) ||
      (ov?.trongSoQt !== undefined && ov.trongSoQt !== trongSoQt)
    const isModified = Boolean(
      scoreChanged ||
        (ov?.credits !== undefined && ov.credits !== course.credits) ||
        ov?.included === false,
    )

    const simCalc = scoreChanged
      ? calculateHustGrade(simDiemQt, simDiemCk, simTrongSoQt)
      : {
          diemHpSo: originalOverall10,
          diemHp4: originalGpa4,
          diemChu: originalLetter,
        }

    rows.push({
      key,
      courseId: course.id,
      code: course.code,
      name: course.name,
      semester: course.semester || grade?.semester || 'HK2 2025-2026',
      credits: simCredits,
      included,
      isCustom: false,
      isModified,
      hasRealGrade,
      originalDiemQt: diemQt,
      originalDiemCk: diemCk,
      originalTrongSoQt: trongSoQt,
      originalOverall10,
      originalGpa4,
      originalLetter,
      simDiemQt,
      simDiemCk,
      simTrongSoQt,
      simOverall10: simCalc.diemHpSo,
      simGpa4: simCalc.diemHp4,
      simLetter: simCalc.diemChu,
    })
  }

  // Các bản ghi điểm từ API mà chưa nằm trong danh sách courses (nếu có)
  for (const grade of grades) {
    if (matchedGradeIds.has(grade.id)) continue
    const { diemQt, diemCk, trongSoQt, hasRealGrade } = extractQtAndCkFromGrade(grade)
    const key = grade.courseId || grade.id
    const baseCredits = grade.credits || 3
    const ov = overrides[key]
    const included = ov?.included ?? true
    const simCredits = ov?.credits !== undefined ? Math.max(1, Math.round(ov.credits)) : baseCredits
    const simTrongSoQt = ov?.trongSoQt !== undefined ? ov.trongSoQt : trongSoQt
    const simDiemQt = ov?.diemQt !== undefined ? ov.diemQt : diemQt
    const simDiemCk = ov?.diemCk !== undefined ? ov.diemCk : diemCk

    const scoreChanged =
      (ov?.diemQt !== undefined && ov.diemQt !== diemQt) ||
      (ov?.diemCk !== undefined && ov.diemCk !== diemCk) ||
      (ov?.trongSoQt !== undefined && ov.trongSoQt !== trongSoQt)
    const isModified = Boolean(
      scoreChanged ||
        (ov?.credits !== undefined && ov.credits !== baseCredits) ||
        ov?.included === false,
    )

    const simCalc = scoreChanged
      ? calculateHustGrade(simDiemQt, simDiemCk, simTrongSoQt)
      : {
          diemHpSo: grade.overallScore,
          diemHp4: grade.gpaScore,
          diemChu: grade.letterGrade,
        }

    rows.push({
      key,
      courseId: grade.courseId,
      code: grade.courseCode || 'HP',
      name: grade.courseName || `Học phần ${grade.courseCode || grade.courseId}`,
      semester: grade.semester || '20261',
      credits: simCredits,
      included,
      isCustom: false,
      isModified,
      hasRealGrade,
      originalDiemQt: diemQt,
      originalDiemCk: diemCk,
      originalTrongSoQt: trongSoQt,
      originalOverall10: grade.overallScore,
      originalGpa4: grade.gpaScore,
      originalLetter: grade.letterGrade,
      simDiemQt,
      simDiemCk,
      simTrongSoQt,
      simOverall10: simCalc.diemHpSo,
      simGpa4: simCalc.diemHp4,
      simLetter: simCalc.diemChu,
    })
  }

  // Các môn học giả định do sinh viên tự thêm để dự đoán kỳ tới
  for (const custom of customCourses) {
    const simCalc = calculateHustGrade(custom.diemQt, custom.diemCk, custom.trongSoQt)
    rows.push({
      key: custom.id,
      courseId: custom.id,
      code: custom.code,
      name: custom.name,
      semester: custom.semester,
      credits: Math.max(1, Math.round(custom.credits || 3)),
      included: custom.included,
      isCustom: true,
      isModified: true,
      hasRealGrade: false,
      originalDiemQt: 0,
      originalDiemCk: 0,
      originalTrongSoQt: custom.trongSoQt,
      originalOverall10: 0,
      originalGpa4: 0,
      originalLetter: '—',
      simDiemQt: custom.diemQt,
      simDiemCk: custom.diemCk,
      simTrongSoQt: custom.trongSoQt,
      simOverall10: simCalc.diemHpSo,
      simGpa4: simCalc.diemHp4,
      simLetter: simCalc.diemChu,
    })
  }

  return rows
}

/**
 * FR-06: Tính toán tác động đối chiếu GPA học kỳ và CPA tích lũy giữa Thực tế và Giả định
 */
export const calculateSimulationImpact = (
  rows: SimulationRow[],
  selectedSemester: string | 'all' = 'all',
): SimulationImpactResult => {
  const round2 = (val: number) => Math.round(val * 100) / 100

  const inSelectedSem = (sem: string) =>
    selectedSemester === 'all' || sem === selectedSemester

  // 1. Tập môn Thực tế (chỉ gồm các môn thật đã có điểm ghi nhận)
  let actSemWeighted10 = 0
  let actSemWeighted4 = 0
  let actSemCredits = 0

  let actAllWeighted10 = 0
  let actAllWeighted4 = 0
  let actAllCredits = 0
  let actPassedCredits = 0

  // 2. Tập môn Giả định (gồm các môn được chọn included và đã có điểm thật hoặc đã nhập điểm giả định)
  let simSemWeighted10 = 0
  let simSemWeighted4 = 0
  let simSemCredits = 0

  let simAllWeighted10 = 0
  let simAllWeighted4 = 0
  let simAllCredits = 0
  let simPassedCredits = 0
  let failedSimulatedCount = 0

  for (const row of rows) {
    // Thực tế
    if (!row.isCustom && row.hasRealGrade) {
      const origCredits = row.credits
      actAllCredits += origCredits
      actAllWeighted10 += row.originalOverall10 * origCredits
      actAllWeighted4 += row.originalGpa4 * origCredits
      if (row.originalOverall10 >= 4.0 && row.originalDiemCk >= 3.0) {
        actPassedCredits += origCredits
      }

      if (inSelectedSem(row.semester)) {
        actSemCredits += origCredits
        actSemWeighted10 += row.originalOverall10 * origCredits
        actSemWeighted4 += row.originalGpa4 * origCredits
      }
    }

    // Giả định
    const shouldEvaluateSim =
      row.included && (row.hasRealGrade || row.isModified || row.isCustom)

    if (shouldEvaluateSim) {
      simAllCredits += row.credits
      simAllWeighted10 += row.simOverall10 * row.credits
      simAllWeighted4 += row.simGpa4 * row.credits

      const isPassed = row.simOverall10 >= 4.0 && row.simDiemCk >= 3.0 && row.simLetter !== 'F'
      if (isPassed) {
        simPassedCredits += row.credits
      } else {
        failedSimulatedCount += 1
      }

      if (inSelectedSem(row.semester)) {
        simSemCredits += row.credits
        simSemWeighted10 += row.simOverall10 * row.credits
        simSemWeighted4 += row.simGpa4 * row.credits
      }
    }
  }

  const actualGpa4 = actSemCredits > 0 ? round2(actSemWeighted4 / actSemCredits) : 0
  const simulatedGpa4 = simSemCredits > 0 ? round2(simSemWeighted4 / simSemCredits) : 0
  const actualGpa10 = actSemCredits > 0 ? round2(actSemWeighted10 / actSemCredits) : 0
  const simulatedGpa10 = simSemCredits > 0 ? round2(simSemWeighted10 / simSemCredits) : 0

  const actualCpa4 = actAllCredits > 0 ? round2(actAllWeighted4 / actAllCredits) : 0
  const simulatedCpa4 = simAllCredits > 0 ? round2(simAllWeighted4 / simAllCredits) : 0
  const actualCpa10 = actAllCredits > 0 ? round2(actAllWeighted10 / actAllCredits) : 0
  const simulatedCpa10 = simAllCredits > 0 ? round2(simAllWeighted10 / simAllCredits) : 0

  const modifiedCount = rows.filter((r) => r.isModified || r.isCustom).length

  return {
    semesterLabel: selectedSemester === 'all' ? 'Tất cả học kỳ' : selectedSemester,
    actualGpa4,
    simulatedGpa4,
    deltaGpa4: round2(simulatedGpa4 - actualGpa4),
    actualGpa10,
    simulatedGpa10,
    deltaGpa10: round2(simulatedGpa10 - actualGpa10),
    actualSemesterCredits: actSemCredits,
    simulatedSemesterCredits: simSemCredits,
    actualCpa4,
    simulatedCpa4,
    deltaCpa4: round2(simulatedCpa4 - actualCpa4),
    actualCpa10,
    simulatedCpa10,
    deltaCpa10: round2(simulatedCpa10 - actualCpa10),
    actualPassedCredits: actPassedCredits,
    simulatedPassedCredits: simPassedCredits,
    deltaPassedCredits: simPassedCredits - actPassedCredits,
    actualTotalCredits: actAllCredits,
    simulatedTotalCredits: simAllCredits,
    actualStanding: getAcademicStanding(actualCpa4).text,
    simulatedStanding: getAcademicStanding(simulatedCpa4).text,
    modifiedCount,
    failedSimulatedCount,
  }
}
