import { describe, it, expect } from 'vitest'
import {
  buildSimulationRows,
  calculateSimulationImpact,
  computeCourseGrade,
  requiredFinalScore,
} from '../lib/score.utils'
import { adaptGradeRawToViewModel } from '../lib/adapters/gradeAdapter'
import { INITIAL_COURSES, INITIAL_GRADES } from '../api/mock/mockData'
import { mockDb } from '../api/mockDb'
import {
  COURSE_CASES,
  TRANSCRIPT,
  TRANSCRIPT_EXPECTED,
} from '../../../backend/src/shared/grading.fixtures'

// Cùng bộ dữ liệu với backend/src/test-grades.ts (NFR-03): UI phải ra đúng số của API
const fixtureGrades = TRANSCRIPT.map((r, i) =>
  adaptGradeRawToViewModel({
    malh: 100 + i,
    mahp: r.mahp,
    hocKy: r.hocKy,
    tinChi: r.credits,
    diemQt: r.diemQt,
    diemCk: r.diemCk,
    trongsoQt: r.trongsoQt,
  }),
)
const fixtureRows = () => buildSimulationRows([], fixtureGrades, {})

describe('Quy tắc điểm dùng chung với server', () => {
  it.each(COURSE_CASES)('QT %s, CK %s, trọng số %s -> %s %s', (qt, ck, weight, score10, letter, gpa4) => {
    expect(computeCourseGrade(qt, ck, weight)).toMatchObject({ score10, letter, gpa4 })
  })

  it('bảng điểm mô phỏng cho đúng CPA và GPA từng kỳ (học lại, kỳ hè, thiếu điểm)', () => {
    const all = calculateSimulationImpact(fixtureRows())
    const { cpa, gpa } = TRANSCRIPT_EXPECTED
    expect(all.actualCpa4).toBe(cpa.gpa4)
    expect(all.actualCpa10).toBe(cpa.gpa10)
    expect(all.actualPassedCredits).toBe(cpa.passedCredits)
    expect(all.actualTotalCredits).toBe(cpa.totalCredits)
    expect(all.actualStanding).toBe(cpa.standing)
    for (const [semester, expected] of Object.entries(gpa)) {
      const impact = calculateSimulationImpact(fixtureRows(), semester)
      expect(impact.actualGpa4).toBe(expected.gpa4)
      expect(impact.actualSemesterCredits).toBe(expected.totalCredits)
    }
  })

  it('adapter dùng kết quả server trả về, không tự tính lại', () => {
    const vm = adaptGradeRawToViewModel({
      malh: 1, diemQt: 8, diemCk: 8, diemHpSo: null, diemHp4: null, diemChu: 'X',
    })
    expect(vm).toMatchObject({ overallScore: null, gpaScore: null, letterGrade: 'X' })
  })

  it('đồ án tốt nghiệp: liệt dưới 5 và bảng mô phỏng dùng đúng ngưỡng', () => {
    const grade = adaptGradeRawToViewModel({
      malh: 9, mahp: 'IT4995', tenHocPhan: 'Đồ án tốt nghiệp', hocKy: '20251', tinChi: 6, diemQt: 4.5, diemCk: 9, trongsoQt: 0.5,
    })
    const [row] = buildSimulationRows([], [grade], {})
    expect(row.simLetter).toBe('F')
    expect(computeCourseGrade(4.5, 9, 0.5).letter).toBe('C+')
  })

  it('tính điểm cuối kỳ tối thiểu theo bước 0.5', () => {
    expect(requiredFinalScore(8, 'A', 0.4)).toBe(9)
    expect(requiredFinalScore(2.5, 'D', 0.5)).toBeNull()
  })
})

describe('FR-06: mô phỏng không đụng điểm thật', () => {
  it('chưa thử gì thì dự kiến khớp thực tế', () => {
    const impact = calculateSimulationImpact(buildSimulationRows(INITIAL_COURSES, INITIAL_GRADES, {}))
    expect(impact.simulatedCpa4).toBe(impact.actualCpa4)
    expect(impact.deltaCpa4).toBe(0)
    expect(impact.modifiedCount).toBe(0)
  })

  it('thử điểm mới đổi số dự kiến, giữ nguyên số thực tế và dữ liệu gốc', () => {
    const snapshot = JSON.stringify(fixtureGrades)
    const rows = buildSimulationRows([], fixtureGrades, { '104': { diemCk: 9 } }) // IT3100 đang thiếu CK
    const impact = calculateSimulationImpact(rows)
    expect(impact.simulatedCpa4).toBe(2.71)
    expect(impact.actualCpa4).toBe(TRANSCRIPT_EXPECTED.cpa.gpa4)
    expect(JSON.stringify(fixtureGrades)).toBe(snapshot)
  })

  it('xóa trống một ô điểm thì môn đó không còn được tính', () => {
    const rows = buildSimulationRows([], fixtureGrades, { '106': { diemCk: null } }) // IT4015 (F, 3 TC)
    expect(calculateSimulationImpact(rows).simulatedTotalCredits).toBe(5)
  })

  it('môn giả định trùng mã là học cải thiện: lấy điểm cao nhất, không cộng đôi tín chỉ', () => {
    const rows = buildSimulationRows([], fixtureGrades, {}, [
      {
        id: 'custom-1', code: 'IT4015', name: 'Học lại', semester: '20262',
        credits: 3, trongSoQt: 0.4, diemQt: 9.5, diemCk: 9.5, included: true,
      },
    ])
    const impact = calculateSimulationImpact(rows, '20262')
    expect(impact.simulatedGpa4).toBe(4)
    expect(impact.simulatedTotalCredits).toBe(TRANSCRIPT_EXPECTED.cpa.totalCredits)
    expect(impact.simulatedPassedCredits).toBe(8)
  })
})

describe('MockDb đồng nhất công thức với API Backend (NFR-03)', () => {
  it('tạo/sửa môn với trongSoQt tùy chỉnh và tính GPA/CPA khớp đúng bộ dữ liệu chuẩn', () => {
    mockDb.resetAll()
    for (const c of [...mockDb.getCourses()]) mockDb.deleteCourse(c.id)
    for (const g of [...mockDb.getGrades()]) mockDb.deleteGrade(g.classId)

    for (const r of TRANSCRIPT) {
      const created = mockDb.createCourse({
        code: r.mahp,
        name: `Môn ${r.mahp}`,
        credits: r.credits,
        trongSoQt: r.trongsoQt,
        semester: r.hocKy,
        status: 'active',
        schedule: { dayOfWeek: 'Monday', timeSlot: '07:30 - 09:50', room: 'D3-201' },
      })
      const saved = mockDb.updateGrade(created.id, { diemQt: r.diemQt, diemCk: r.diemCk })
      expect(saved.trongSoQt).toBe(r.trongsoQt)
      expect(saved.updatedAt).toBeTruthy()
    }

    const cpa = mockDb.getCpa()
    expect(cpa).toMatchObject({
      cpa: TRANSCRIPT_EXPECTED.cpa.gpa4,
      gpa10: TRANSCRIPT_EXPECTED.cpa.gpa10,
      totalCredits: TRANSCRIPT_EXPECTED.cpa.totalCredits,
      totalAccumulatedCredits: TRANSCRIPT_EXPECTED.cpa.passedCredits,
      failedCredits: TRANSCRIPT_EXPECTED.cpa.failedCredits,
      standing: TRANSCRIPT_EXPECTED.cpa.standing,
    })

    for (const [sem, expected] of Object.entries(TRANSCRIPT_EXPECTED.gpa)) {
      const gpa = mockDb.getGpa(sem)
      expect(gpa.gpa4).toBe(expected.gpa4)
      expect(gpa.totalCredits).toBe(expected.totalCredits)
    }

    // Đổi trongSoQt trên môn học phải tự tính lại điểm tổng kết của dòng điểm
    const custom = mockDb.createCourse({
      code: 'IT4999',
      name: 'Chuyên đề',
      credits: 3,
      trongSoQt: 0.25,
      semester: '20262',
      status: 'active',
      schedule: { dayOfWeek: 'Tuesday', timeSlot: '07:30 - 09:50', room: 'D3-202' },
    })
    expect(mockDb.updateGrade(custom.id, { diemQt: 10, diemCk: 6 }).overallScore).toBe(7)
    mockDb.updateCourse(custom.id, { trongSoQt: 0.5 })
    const updatedGrade = mockDb.getGrades().find((g) => g.classId === custom.id)
    expect(updatedGrade?.overallScore).toBe(8)
    expect(updatedGrade?.letterGrade).toBe('B+')

    mockDb.resetAll()
  })
})
