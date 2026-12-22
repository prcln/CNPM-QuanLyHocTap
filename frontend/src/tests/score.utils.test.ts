import { describe, it, expect } from 'vitest'
import {
  calculateHustGrade,
  calculateGradeDetail,
  calculateRequiredFinalScore,
  buildSimulationRows,
  calculateSimulationImpact,
} from '../lib/score.utils'
import { INITIAL_COURSES, INITIAL_GRADES } from '../api/mock/mockData'

describe('HUST Score & GPA Calculation Suite (Guardrail 3)', () => {
  it('tính đúng điểm tổng kết hệ 10 theo trọng số quá trình và cuối kỳ', () => {
    // diemQt = 8.0, diemCk = 9.0, trongso_qt = 0.4
    // 8.0 * 0.4 + 9.0 * 0.6 = 3.2 + 5.4 = 8.6
    const res = calculateHustGrade(8.0, 9.0, 0.4)
    expect(res.diemHpSo).toBe(8.6)
    expect(res.diemChu).toBe('A')
    expect(res.diemHp4).toBe(3.7)
  })

  it('đạt A+ khi điểm tổng kết >= 9.0', () => {
    const res = calculateHustGrade(9.5, 9.0, 0.3) // 9.5 * 0.3 + 9.0 * 0.7 = 2.85 + 6.3 = 9.15 -> 9.2
    expect(res.diemHpSo).toBeGreaterThanOrEqual(9.0)
    expect(res.diemChu).toBe('A+')
    expect(res.diemHp4).toBe(4.0)
  })

  it('bị điểm F (liệt) khi điểm thi cuối kỳ < 3.0 dù điểm quá trình 10', () => {
    // Điểm thi cuối kỳ dưới 3.0 bị liệt theo quy chế ĐHBK
    const res = calculateHustGrade(10, 2.5, 0.5)
    expect(res.diemChu).toBe('F')
    expect(res.diemHp4).toBe(0.0)
  })

  it('bị điểm F khi điểm tổng kết < 4.0', () => {
    const res = calculateHustGrade(4.0, 3.5, 0.4) // 4*0.4 + 3.5*0.6 = 1.6 + 2.1 = 3.7
    expect(res.diemHpSo).toBe(3.7)
    expect(res.diemChu).toBe('F')
    expect(res.diemHp4).toBe(0.0)
  })

  it('tính đúng các dải điểm B+, B, C+, C, D+, D', () => {
    // B+ (8.0 - 8.4)
    expect(calculateHustGrade(8.0, 8.2, 0.4).diemChu).toBe('B+')
    // B (7.0 - 7.9)
    expect(calculateHustGrade(7.0, 7.5, 0.4).diemChu).toBe('B')
    // C+ (6.5 - 6.9)
    expect(calculateHustGrade(6.5, 6.8, 0.4).diemChu).toBe('C+')
    // C (5.5 - 6.4)
    expect(calculateHustGrade(6.0, 6.0, 0.4).diemChu).toBe('C')
    // D+ (5.0 - 5.4)
    expect(calculateHustGrade(5.0, 5.2, 0.4).diemChu).toBe('D+')
    // D (4.0 - 4.9)
    expect(calculateHustGrade(4.5, 4.0, 0.4).diemChu).toBe('D')
  })

  it('xử lý an toàn khi đầu vào ngoài biên (âm hoặc vượt quá 10)', () => {
    const under = calculateHustGrade(-5, -2, 0.4)
    expect(under.diemHpSo).toBe(0)
    expect(under.diemChu).toBe('F')

    const over = calculateHustGrade(15, 12, 0.4)
    expect(over.diemHpSo).toBe(10)
    expect(over.diemChu).toBe('A+')
  })

  it('calculateGradeDetail chuyển đổi đúng 3 đầu điểm thành phần thành diemQt', () => {
    // attendance = 10, midterm = 8, practical = 9
    // 10*0.2 + 8*0.4 + 9*0.4 = 2.0 + 3.2 + 3.6 = 8.8
    const detail = calculateGradeDetail(10, 8, 9, 8.5, 0.4)
    expect(detail.diemQt).toBe(8.8)
    expect(detail.diemCk).toBe(8.5)
    expect(detail.overallScore).toBe(8.6)
  })
})

describe('FR-06: What-If Grade Simulator & GPA/CPA Impact Suite', () => {
  it('khi chưa nhập điểm giả định (overrides rỗng), GPA và CPA dự kiến khớp 100% điểm thật (delta = 0)', () => {
    const rows = buildSimulationRows(INITIAL_COURSES, INITIAL_GRADES, {}, [])
    const impact = calculateSimulationImpact(rows, 'HK2 2025-2026')

    expect(impact.modifiedCount).toBe(0)
    expect(impact.deltaGpa4).toBe(0)
    expect(impact.deltaCpa4).toBe(0)
    expect(impact.simulatedGpa4).toBe(impact.actualGpa4)
    expect(impact.simulatedCpa4).toBe(impact.actualCpa4)
  })

  it('nhập điểm giả định theo kỳ/môn cập nhật đúng GPA kỳ và CPA tích lũy mà không làm biến đổi mảng điểm thật', () => {
    const coursesSnapshot = JSON.stringify(INITIAL_COURSES)
    const gradesSnapshot = JSON.stringify(INITIAL_GRADES)

    // Thử hạ điểm môn SE104 (4 TC, HK2 2025-2026) xuống điểm liệt CK = 2.0 -> F (0.0)
    const rowsDrop = buildSimulationRows(
      INITIAL_COURSES,
      INITIAL_GRADES,
      { 'c-se104': { diemQt: 9.0, diemCk: 2.0 } },
      [],
    )
    const impactHk2 = calculateSimulationImpact(rowsDrop, 'HK2 2025-2026')
    const impactHk1 = calculateSimulationImpact(rowsDrop, 'HK1 2025-2026')

    expect(impactHk2.deltaGpa4).toBeLessThan(0)
    expect(impactHk2.deltaCpa4).toBeLessThan(0)
    expect(impactHk2.failedSimulatedCount).toBe(1)
    expect(impactHk2.simulatedPassedCredits).toBe(impactHk2.actualPassedCredits - 4)

    // Kỳ HK1 không chứa SE104 nên GPA riêng của HK1 không đổi, nhưng CPA toàn khóa vẫn giảm
    expect(impactHk1.deltaGpa4).toBe(0)
    expect(impactHk1.deltaCpa4).toBeLessThan(0)

    // Đảm bảo dữ liệu gốc hoàn toàn bất biến (không ghi vào điểm thật)
    expect(JSON.stringify(INITIAL_COURSES)).toBe(coursesSnapshot)
    expect(JSON.stringify(INITIAL_GRADES)).toBe(gradesSnapshot)

    // Khi Reset (xóa overrides về {}), mọi chỉ số quay về đúng điểm thật
    const resetRows = buildSimulationRows(INITIAL_COURSES, INITIAL_GRADES, {}, [])
    const resetImpact = calculateSimulationImpact(resetRows, 'HK2 2025-2026')
    expect(resetImpact.simulatedGpa4).toBe(impactHk2.actualGpa4)
    expect(resetImpact.simulatedCpa4).toBe(impactHk2.actualCpa4)
    expect(resetImpact.deltaGpa4).toBe(0)
    expect(resetImpact.deltaCpa4).toBe(0)
  })

  it('hỗ trợ thêm môn học giả định mới và tính đúng điểm cuối kỳ mục tiêu (calculateRequiredFinalScore)', () => {
    // Với QT = 8.0, trọng số 0.4: để đạt A (>= 8.5, làm tròn từ 8.45): 8.0*0.4 + ck*0.6 >= 8.45 -> ck >= 8.75 -> 8.8
    const reqA = calculateRequiredFinalScore(8.0, 'A', 0.4)
    expect(reqA.achievable).toBe(true)
    expect(reqA.requiredCk).toBe(8.8)

    // Với QT = 2.0, trọng số 0.5: tối đa 2.0*0.5 + 10*0.5 = 6.0 -> không thể đạt A+
    const reqImpossible = calculateRequiredFinalScore(2.0, 'A+', 0.5)
    expect(reqImpossible.achievable).toBe(false)
    expect(reqImpossible.requiredCk).toBeNull()

    // Thêm môn giả định 4 tín chỉ đạt A+ (4.0) giúp tăng tín chỉ tích lũy dự kiến
    const rowsWithCustom = buildSimulationRows(INITIAL_COURSES, INITIAL_GRADES, {}, [
      {
        id: 'custom-1',
        code: 'IT4060',
        name: 'Trí tuệ nhân tạo',
        semester: 'HK1 2026-2027',
        credits: 4,
        trongSoQt: 0.4,
        diemQt: 9.5,
        diemCk: 9.5,
        included: true,
      },
    ])
    const impact = calculateSimulationImpact(rowsWithCustom, 'HK1 2026-2027')
    expect(impact.simulatedGpa4).toBe(4.0)
    expect(impact.simulatedPassedCredits).toBe(impact.actualPassedCredits + 4)
  })
})

