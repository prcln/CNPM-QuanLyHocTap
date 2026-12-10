/**
 * Quy tắc tính điểm theo Quy chế đào tạo ĐHBK Hà Nội (QĐ 4600/QĐ-ĐHBK, 2023), Điều 5, 7, 12.
 *
 * Nguồn công thức DUY NHẤT (NFR-03): backend và frontend cùng import file này,
 * nên file không được import bất kỳ thứ gì.
 */

export const GRADE_SCALE = [
  { letter: "A+", min10: 9.5, gpa4: 4 },
  { letter: "A", min10: 8.5, gpa4: 4 },
  { letter: "B+", min10: 8, gpa4: 3.5 },
  { letter: "B", min10: 7, gpa4: 3 },
  { letter: "C+", min10: 6.5, gpa4: 2.5 },
  { letter: "C", min10: 5.5, gpa4: 2 },
  { letter: "D+", min10: 5, gpa4: 1.5 },
  { letter: "D", min10: 4, gpa4: 1 },
] as const;

/** Điểm thành phần dưới ngưỡng này là điểm liệt (Điều 5.5). */
export const FAIL_COMPONENT_BELOW = 3;
/** Điểm thành phần "có thể lẻ tới 0,5" (Điều 5.5). */
export const SCORE_STEP = 0.5;
/** Dùng khi lớp chưa khai báo `trongso_qt`. */
export const DEFAULT_PROCESS_WEIGHT = 0.4;
/** Điểm X: học phần thiếu dữ liệu đánh giá, không tính vào GPA/CPA (Điều 5.8). */
export const INCOMPLETE_LETTER = "X";
/**
 * Ngoại ngữ cơ bản, Giáo dục thể chất, GDQP-AN không tính vào GPA/CPA (Điều 12).
 * CSDL chưa có cột đánh dấu nên nhận diện theo tiền tố mã học phần.
 */
export const NON_GPA_COURSE_PREFIXES = ["PE", "MIL", "FL1"];

export interface CourseGrade {
  /** Điểm học phần thang 10; null khi còn thiếu đầu điểm. */
  score10: number | null;
  gpa4: number | null;
  letter: string;
  passed: boolean;
}

export const isValidScore = (value: unknown): value is number =>
  typeof value === "number" && value >= 0 && value <= 10 && Number.isInteger(value / SCORE_STEP);

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value));

/** Đổi sang số nguyên phần trăm để phép làm tròn không bị sai số dấu phẩy động. */
const hundredths = (value: number) => Math.round(value * 100);

export function computeCourseGrade(
  diemQt: number | null | undefined,
  diemCk: number | null | undefined,
  trongsoQt: number | null | undefined = DEFAULT_PROCESS_WEIGHT,
): CourseGrade {
  const weightQt = hundredths(clamp(trongsoQt ?? DEFAULT_PROCESS_WEIGHT, 1));
  const components = [
    { score: diemQt, weight: weightQt },
    { score: diemCk, weight: 100 - weightQt },
  ].filter((c) => c.weight > 0); // Học phần dưới 2 TC có thể chỉ có điểm cuối kỳ

  if (components.some((c) => c.score === null || c.score === undefined || Number.isNaN(c.score))) {
    return { score10: null, gpa4: null, letter: INCOMPLETE_LETTER, passed: false };
  }

  const total = components.reduce((sum, c) => sum + hundredths(clamp(c.score!, 10)) * c.weight, 0);
  const score10 = Math.round(total / 1000) / 10;
  const failedComponent = components.some((c) => c.score! < FAIL_COMPONENT_BELOW);
  const band = failedComponent ? undefined : GRADE_SCALE.find((g) => score10 >= g.min10);

  return { score10, gpa4: band?.gpa4 ?? 0, letter: band?.letter ?? "F", passed: Boolean(band) };
}

/**
 * Điểm cuối kỳ thấp nhất để đạt điểm chữ mục tiêu; null nếu không thể đạt.
 */
export function requiredFinalScore(
  diemQt: number,
  targetLetter: string,
  trongsoQt: number = DEFAULT_PROCESS_WEIGHT,
): number | null {
  const target = GRADE_SCALE.find((g) => g.letter === targetLetter);
  if (!target) return null;
  for (let ck = FAIL_COMPONENT_BELOW; ck <= 10; ck += SCORE_STEP) {
    const { score10, passed } = computeCourseGrade(diemQt, ck, trongsoQt);
    if (passed && score10! >= target.min10) return ck;
  }
  return null;
}

export const countsTowardGpa = (mahp: string) =>
  !NON_GPA_COURSE_PREFIXES.some((prefix) => mahp.trim().toUpperCase().startsWith(prefix));

/** Kết quả học kỳ hè (mã kết thúc bằng 3) được đánh giá ở kỳ chính kế tiếp (Điều 12.4). */
export const evaluationSemester = (hocKy: string) => {
  const summer = /^(\d{4})3$/.exec(hocKy.trim());
  return summer ? `${Number(summer[1]) + 1}1` : hocKy.trim();
};

export interface Attempt {
  /** Mã học phần: các lần học cùng mã là học lại / học cải thiện. */
  mahp: string;
  credits: number;
  grade: CourseGrade;
}

/** Điểm lần cao nhất là điểm chính thức (Điều 5.7). Bỏ lần chưa đủ điểm. */
export function officialAttempts<T extends Attempt>(attempts: T[]): T[] {
  const best = new Map<string, T>();
  for (const attempt of attempts) {
    if (attempt.grade.score10 === null) continue;
    const key = attempt.mahp.trim().toUpperCase();
    const current = best.get(key);
    const better =
      !current ||
      attempt.grade.gpa4! > current.grade.gpa4! ||
      (attempt.grade.gpa4 === current.grade.gpa4 && attempt.grade.score10 > current.grade.score10!);
    if (better) best.set(key, attempt);
  }
  return [...best.values()];
}

export interface AcademicSummary {
  /** Trung bình thang 4 theo tín chỉ, làm tròn 2 chữ số (GPA hoặc CPA). */
  gpa4: number;
  /** Trung bình thang 10, chỉ để tham khảo (quy chế xếp loại theo thang 4). */
  gpa10: number;
  /** Số tín chỉ đưa vào mẫu số. */
  totalCredits: number;
  passedCredits: number;
  failedCredits: number;
  /** null khi chưa có học phần nào đủ điểm. */
  standing: string | null;
}

export const academicStanding = (gpa4: number): string => {
  if (gpa4 >= 3.6) return "Xuất sắc";
  if (gpa4 >= 3.2) return "Giỏi";
  if (gpa4 >= 2.5) return "Khá";
  if (gpa4 >= 2) return "Trung bình";
  if (gpa4 >= 1) return "Yếu";
  return "Kém";
};

/**
 * Tổng hợp một tập học phần. GPA kỳ: truyền các lần học của kỳ đó; CPA: truyền toàn bộ.
 */
export function summarize(attempts: Attempt[]): AcademicSummary {
  const counted = officialAttempts(attempts.filter((a) => countsTowardGpa(a.mahp) && a.credits > 0));
  let totalCredits = 0;
  let passedCredits = 0;
  let sum4 = 0;
  let sum10 = 0;
  for (const { credits, grade } of counted) {
    totalCredits += credits;
    if (grade.passed) passedCredits += credits;
    sum4 += hundredths(grade.gpa4!) * credits;
    sum10 += hundredths(grade.score10!) * credits;
  }
  const gpa4 = totalCredits ? Math.round(sum4 / totalCredits) / 100 : 0;
  return {
    gpa4,
    gpa10: totalCredits ? Math.round(sum10 / totalCredits) / 100 : 0,
    totalCredits,
    passedCredits,
    failedCredits: totalCredits - passedCredits,
    standing: totalCredits ? academicStanding(gpa4) : null,
  };
}
