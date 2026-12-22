import { gradeRepository, GradeItem, GradeWrite } from "../repositories/grade.repository.js";
import { classRepository } from "../repositories/class.repository.js";
import { AppError } from "../utils/response.utils.js";
import {
  computeCourseGrade,
  evaluationSemester,
  isValidScore,
  summarize,
  AcademicSummary,
  Attempt,
  DEFAULT_PROCESS_WEIGHT,
  SCORE_STEP,
} from "../shared/grading.js";

export interface HypotheticalGradeInput {
  malh?: number;
  mahp?: string;
  tenHocPhan?: string;
  hocKy?: string;
  tinChi?: number;
  trongsoQt?: number;
  diemQt?: number | null;
  diemCk?: number | null;
  included?: boolean;
  isCustom?: boolean;
}

const toScore = (value: string | null) => (value === null ? null : Number(value));
const toWeight = (value: string | number | null | undefined) =>
  value === null || value === undefined ? DEFAULT_PROCESS_WEIGHT : Number(value);

const toIso = (value: Date | string | undefined) =>
  value instanceof Date ? value.toISOString() : value;

/** Dòng điểm trả cho client: điểm học phần luôn do server tính. */
export function toGradeView(row: GradeItem) {
  const diemQt = toScore(row.diemQt);
  const diemCk = toScore(row.diemCk);
  const grade = computeCourseGrade(diemQt, diemCk, toWeight(row.trongsoQt), row.tenHocPhan);
  return {
    ...row,
    diemQt,
    diemCk,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
    diemHpSo: grade.score10,
    diemHp4: grade.gpa4,
    diemChu: grade.letter,
    dat: grade.passed,
  };
}

interface TranscriptItem extends Attempt {
  malh?: number;
  tenHocPhan: string;
  hocKy: string;
  diemQt: number | null;
  diemCk: number | null;
  trongsoQt: number;
}

const toTranscriptItem = (row: GradeItem): TranscriptItem => {
  const diemQt = toScore(row.diemQt);
  const diemCk = toScore(row.diemCk);
  const trongsoQt = toWeight(row.trongsoQt);
  return {
    malh: row.malh,
    mahp: row.mahp ?? "",
    tenHocPhan: row.tenHocPhan ?? "",
    hocKy: row.hocKy ?? "",
    credits: Number(row.tinChi ?? 0),
    diemQt,
    diemCk,
    trongsoQt,
    grade: computeCourseGrade(diemQt, diemCk, trongsoQt, row.tenHocPhan),
  };
};

const inSemester = <T extends { hocKy: string }>(items: T[], semester?: string) =>
  semester ? items.filter((i) => evaluationSemester(i.hocKy) === evaluationSemester(semester)) : items;

/** Kỳ đánh giá có học phần đủ điểm, cũ trước mới sau. */
const gradedSemesters = (items: TranscriptItem[]) =>
  [...new Set(items.filter((i) => i.grade.score10 !== null && i.hocKy).map((i) => evaluationSemester(i.hocKy)))].sort();

const round2 = (value: number) => Math.round(value * 100) / 100;

const compare = (actual: AcademicSummary, simulated: AcademicSummary) => ({
  actual4: actual.gpa4,
  simulated4: simulated.gpa4,
  delta4: round2(simulated.gpa4 - actual.gpa4),
  actual10: actual.gpa10,
  simulated10: simulated.gpa10,
  delta10: round2(simulated.gpa10 - actual.gpa10),
});

const assertScore = (value: unknown, field: string) => {
  if (value === undefined || value === null || isValidScore(value)) return;
  throw new AppError(`${field} phải là số từ 0 đến 10, bước ${SCORE_STEP}`, 400);
};

export class GradeService {
  async getStudentGrades(masv: number) {
    return (await gradeRepository.getGradesByStudent(masv)).map(toGradeView);
  }

  async getStudentGradeInClass(malh: number, masv: number) {
    const row = await gradeRepository.getGradeByClassAndStudent(malh, masv);
    return row ? toGradeView(row) : null;
  }

  async upsertGrade(data: GradeWrite) {
    if (!Number.isInteger(data.malh) || !Number.isInteger(data.masv)) {
      throw new AppError("Thiếu hoặc sai mã lớp / mã sinh viên", 400);
    }
    if (data.diemQt === undefined && data.diemCk === undefined) {
      throw new AppError("Cần gửi ít nhất một trong hai: diemQt, diemCk", 400);
    }
    assertScore(data.diemQt, "Điểm quá trình");
    assertScore(data.diemCk, "Điểm cuối kỳ");

    // Chỉ ghi điểm cho thành viên của lớp, hoặc sửa dòng điểm đã có (sinh viên đã rời lớp)
    const enrolled = (await classRepository.findIdsByStudent(data.masv)).includes(data.malh);
    if (!enrolled && !(await gradeRepository.getGradeByClassAndStudent(data.malh, data.masv))) {
      throw new AppError("Sinh viên không thuộc lớp học này", 403);
    }
    return toGradeView(await gradeRepository.upsertGrade(data));
  }

  async deleteGrade(malh: number, masv: number) {
    if (!(await gradeRepository.deleteGrade(malh, masv))) {
      throw new AppError("Không có điểm để xóa", 404);
    }
  }

  /** GPA một kỳ (mặc định: kỳ gần nhất có điểm) kèm danh sách GPA từng kỳ. */
  async getGpa(masv: number, semester?: string) {
    const items = (await gradeRepository.getGradesByStudent(masv)).map(toTranscriptItem);
    const semesters = gradedSemesters(items).map((hocKy) => ({
      semester: hocKy,
      ...summarize(inSemester(items, hocKy)),
    }));
    const selected = semester ? evaluationSemester(semester) : (semesters.at(-1)?.semester ?? null);
    const scoped = selected ? inSemester(items, selected) : [];
    return { semester: selected, ...summarize(scoped), semesters };
  }

  async getCpa(masv: number) {
    const items = (await gradeRepository.getGradesByStudent(masv)).map(toTranscriptItem);
    const total = summarize(items);
    return {
      masv,
      cpa: total.gpa4,
      gpa10: total.gpa10,
      totalCredits: total.totalCredits,
      totalAccumulatedCredits: total.passedCredits,
      failedCredits: total.failedCredits,
      standing: total.standing,
    };
  }

  /** FR-06: chỉ đọc, không ghi điểm giả định vào bất kỳ đâu. */
  async simulateStudentGrades(
    masv: number,
    payload: { semester?: string; hypotheticalGrades?: HypotheticalGradeInput[] },
  ) {
    const overrides = payload.hypotheticalGrades ?? [];
    for (const o of overrides) {
      for (const value of [o.diemQt, o.diemCk]) {
        if (value !== undefined && value !== null && !(typeof value === "number" && value >= 0 && value <= 10)) {
          throw new AppError("Điểm giả định phải là số từ 0 đến 10", 400);
        }
      }
    }
    const semester = payload.semester && payload.semester !== "all" ? payload.semester : undefined;
    const actual = (await gradeRepository.getGradesByStudent(masv)).map(toTranscriptItem);

    const apply = (base: TranscriptItem, o: HypotheticalGradeInput) => {
      const diemQt = o.diemQt !== undefined ? o.diemQt : base.diemQt;
      const diemCk = o.diemCk !== undefined ? o.diemCk : base.diemCk;
      const trongsoQt = o.trongsoQt !== undefined ? Number(o.trongsoQt) : base.trongsoQt;
      return {
        ...base,
        credits: o.tinChi !== undefined ? Number(o.tinChi) : base.credits,
        diemQt,
        diemCk,
        trongsoQt,
        grade: computeCourseGrade(diemQt, diemCk, trongsoQt, base.tenHocPhan),
      };
    };

    const simulated: (TranscriptItem & { isModified: boolean; isCustom: boolean })[] = [];
    for (const base of actual) {
      // Ưu tiên malh: các lần học lại có cùng mahp nhưng khác lớp
      const o = overrides.find(
        (x) => !x.isCustom && (x.malh !== undefined ? Number(x.malh) === base.malh : x.mahp === base.mahp),
      );
      if (o?.included === false) continue;
      simulated.push({ ...(o ? apply(base, o) : base), isModified: Boolean(o), isCustom: false });
    }
    for (const o of overrides.filter((x) => x.isCustom && x.included !== false)) {
      const blank: TranscriptItem = {
        mahp: o.mahp || `GIADINH-${simulated.length}`,
        tenHocPhan: o.tenHocPhan || "Học phần giả định",
        hocKy: o.hocKy || semester || "",
        credits: 3,
        diemQt: null,
        diemCk: null,
        trongsoQt: DEFAULT_PROCESS_WEIGHT,
        grade: computeCourseGrade(null, null),
      };
      simulated.push({ ...apply(blank, o), isModified: true, isCustom: true });
    }

    const actualCpa = summarize(actual);
    const simulatedCpa = summarize(simulated);
    const simulatedGpa = summarize(inSemester(simulated, semester));

    return {
      persisted: false,
      semester: semester ?? "all",
      gpa: {
        ...compare(summarize(inSemester(actual, semester)), simulatedGpa),
        credits: simulatedGpa.totalCredits,
      },
      cpa: {
        ...compare(actualCpa, simulatedCpa),
        actualPassedCredits: actualCpa.passedCredits,
        simulatedPassedCredits: simulatedCpa.passedCredits,
        actualStanding: actualCpa.standing,
        simulatedStanding: simulatedCpa.standing,
      },
      items: simulated.map(({ grade, ...item }) => ({
        ...item,
        diemHpSo: grade.score10,
        diemHp4: grade.gpa4,
        diemChu: grade.letter,
      })),
    };
  }
}

export const gradeService = new GradeService();
