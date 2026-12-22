/**
 * Bộ dữ liệu đối chiếu dùng chung cho test backend (API) và frontend (UI): cùng đầu vào phải
 * ra cùng kết quả. Kết quả mong đợi được tính tay theo quy chế, không sinh từ grading.ts.
 */

/** [điểm QT, điểm CK, trọng số QT, điểm HP, điểm chữ, thang 4] */
export const COURSE_CASES: [number | null, number | null, number, number | null, string, number | null][] = [
  [10, 10, 0.4, 10, "A+", 4],
  [9.5, 9.5, 0.4, 9.5, "A+", 4],
  [9.5, 9, 0.3, 9.2, "A", 4],
  [8.5, 8.5, 0.5, 8.5, "A", 4],
  [8, 8, 0.4, 8, "B+", 3.5],
  [7, 7, 0.4, 7, "B", 3],
  [6.5, 6.5, 0.4, 6.5, "C+", 2.5],
  [5.5, 5.5, 0.4, 5.5, "C", 2],
  [5, 5, 0.4, 5, "D+", 1.5],
  [4, 4, 0.4, 4, "D", 1],
  [3.5, 4, 0.4, 3.8, "F", 0],
  [0, 0, 0.4, 0, "F", 0],
  // Cùng điểm thành phần, trọng số khác nhau
  [10, 5, 0.2, 6, "C", 2],
  [10, 5, 0.5, 7.5, "B", 3],
  // Làm tròn nửa lên: 8,45 -> 8,5 (A); 3,95 -> 4,0 (D); 8,42 -> 8,4 (B+)
  [9.5, 8, 0.3, 8.5, "A", 4],
  [4.5, 3.5, 0.45, 4, "D", 1],
  [9, 8, 0.42, 8.4, "B+", 3.5],
  // Ngưỡng điểm liệt đúng bằng 3.0 không bị liệt; dưới 3.0 bị F dù tổng kết cao
  [3, 5, 0.5, 4, "D", 1],
  [10, 2.5, 0.5, 6.3, "F", 0],
  [2.5, 10, 0.5, 6.3, "F", 0],
  // Chỉ có một đầu điểm có trọng số > 0 (trọng số QT = 0 hoặc = 1)
  [null, 7, 0, 7, "B", 3],
  [8, null, 1, 8, "B+", 3.5],
  // Thiếu đầu điểm có trọng số > 0
  [8, null, 0.4, null, "X", null],
  [null, 8, 0.4, null, "X", null],
  [null, null, 0.4, null, "X", null],
];

export interface FixtureRecord {
  mahp: string;
  hocKy: string;
  credits: number;
  diemQt: number | null;
  diemCk: number | null;
  trongsoQt: number;
}

/** Bảng điểm mẫu: có học lại, học cải thiện, kỳ hè, thiếu điểm và học phần không tính GPA. */
export const TRANSCRIPT: FixtureRecord[] = [
  { mahp: "IT3040", hocKy: "20251", credits: 3, diemQt: 5, diemCk: 2, trongsoQt: 0.4 }, // F (điểm liệt)
  { mahp: "IT3040", hocKy: "20252", credits: 3, diemQt: 8, diemCk: 8, trongsoQt: 0.4 }, // học lại: B+
  { mahp: "IT3080", hocKy: "20251", credits: 2, diemQt: 7, diemCk: 7, trongsoQt: 0.4 }, // B
  { mahp: "IT3080", hocKy: "20253", credits: 2, diemQt: 5, diemCk: 5, trongsoQt: 0.4 }, // cải thiện thấp hơn: D+
  { mahp: "IT3100", hocKy: "20261", credits: 4, diemQt: 9, diemCk: null, trongsoQt: 0.3 }, // X
  { mahp: "PE1010", hocKy: "20251", credits: 1, diemQt: 10, diemCk: 10, trongsoQt: 0.4 }, // không tính GPA
  { mahp: "IT4015", hocKy: "20261", credits: 3, diemQt: 3, diemCk: 3, trongsoQt: 0.4 }, // F
];

export const TRANSCRIPT_EXPECTED = {
  // Chính thức: IT3040 B+ (3 TC), IT3080 B (2 TC), IT4015 F (3 TC) => (10,5 + 6 + 0) / 8
  cpa: { gpa4: 2.06, gpa10: 5.88, totalCredits: 8, passedCredits: 5, failedCredits: 3, standing: "Trung bình" },
  gpa: {
    // IT3040 F (3 TC), IT3080 B (2 TC) => 6 / 5
    "20251": { gpa4: 1.2, totalCredits: 5 },
    "20252": { gpa4: 3.5, totalCredits: 3 },
    // Gồm cả kỳ hè 20253: IT3080 D+ (2 TC), IT4015 F (3 TC) => 3 / 5
    "20261": { gpa4: 0.6, totalCredits: 5 },
  },
};
