/**
 * Học kỳ HUST chứa ngày `date` ("YYYY-MM-DD"), theo mã của CTSV và bảng `hoc_ky`:
 * "20261" là học kỳ 1 năm học 2026-2027, "20262" học kỳ 2, "20263" học kỳ hè.
 *
 *
 * Chia theo tháng: 9 đến tháng 1 năm sau là kỳ 1, tháng 2-6 là kỳ 2, tháng 7-8 là kỳ hè.
 * Trả `undefined` khi chuỗi không đúng dạng: hoạt động đó được tính cho mọi học kỳ.
 */
export function semesterOf(date: string): string | undefined {
  const match = /^(\d{4})-(0[1-9]|1[0-2])-\d{2}/.exec(date);
  if (!match) return undefined;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month >= 9) return `${year}1`;
  // Từ tháng 1 đến tháng 8 vẫn thuộc năm học bắt đầu từ năm trước.
  return `${year - 1}${month === 1 ? 1 : month <= 6 ? 2 : 3}`;
}

/** Hoạt động thuộc học kỳ `target`. Không xác định được một trong hai thì giữ lại. */
export function inSemester(date: string, target: string | undefined): boolean {
  const semester = semesterOf(date);
  return !semester || !target || semester === target;
}
