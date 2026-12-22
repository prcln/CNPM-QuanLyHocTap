import { AppError } from "./response.utils.js";

/** Mọi ngày giờ lịch học là giờ Việt Nam (UTC+7, không có giờ mùa hè). */
export const TIMEZONE = "Asia/Ho_Chi_Minh";

/** Dự phòng khi chưa đọc được bảng tiet_hoc; khớp db/seed.ts */
export const DEFAULT_PERIODS = [
  ["06:45", "07:30"], ["07:30", "08:15"], ["08:25", "09:10"], ["09:20", "10:05"],
  ["10:15", "11:00"], ["11:00", "11:45"], ["12:30", "13:15"], ["13:15", "14:00"],
  ["14:10", "14:55"], ["15:05", "15:50"], ["16:00", "16:45"], ["16:45", "17:30"],
].map(([start, end], i) => ({ tietHocSo: i + 1, startTime: start, endTime: end }));

export const MAX_WEEKS = 30;

export interface TimeSlot {
  /** 2 = Thứ Hai ... 7 = Thứ Bảy, 8 = Chủ Nhật */
  ngayTrongTuan: number;
  tietBatDau: number;
  tietKetThuc: number;
  /** Rỗng = học mọi tuần của học kỳ */
  tuanHoc: number[];
}

export interface SessionInput extends TimeSlot {
  diaDiem: string;
  phongHoc: string | null;
}

export const slotsOverlap = (a: TimeSlot, b: TimeSlot): boolean =>
  a.ngayTrongTuan === b.ngayTrongTuan &&
  a.tietBatDau <= b.tietKetThuc &&
  b.tietBatDau <= a.tietKetThuc &&
  (a.tuanHoc.length === 0 || b.tuanHoc.length === 0 || a.tuanHoc.some((w) => b.tuanHoc.includes(w)));

/** Khóa để so trùng phòng; null = không chiếm phòng (chưa xếp phòng hoặc học trực tuyến). */
export function roomKey(s: { diaDiem: string; phongHoc?: string | null }): string | null {
  const room = s.phongHoc?.trim().toUpperCase();
  if (!room || /ONLINE|TEAMS|ZOOM/.test(room)) return null;
  return `${s.diaDiem.trim().toUpperCase()}|${room}`;
}

export const describeSlot = (s: TimeSlot): string =>
  `${s.ngayTrongTuan === 8 ? "Chủ nhật" : `thứ ${s.ngayTrongTuan}`} tiết ${s.tietBatDau}-${s.tietKetThuc}`;

const PLACE = /^[\p{L}\p{N} .\-_/()]+$/u;

function integer(value: unknown, min: number, max: number, message: string): number {
  const n = typeof value === "number" || (typeof value === "string" && value.trim()) ? Number(value) : NaN;
  if (!Number.isInteger(n) || n < min || n > max) throw new AppError(message, 400);
  return n;
}

export function cleanSession(input: Record<string, unknown>, maxWeek: number): SessionInput {
  const ngayTrongTuan = integer(input.ngayTrongTuan, 2, 8, "ngayTrongTuan phải từ 2 (Thứ Hai) đến 8 (Chủ nhật)");
  const tietBatDau = integer(input.tietBatDau, 1, 12, "tietBatDau phải từ 1 đến 12");
  const tietKetThuc = integer(input.tietKetThuc, 1, 12, "tietKetThuc phải từ 1 đến 12");
  if (tietKetThuc < tietBatDau) throw new AppError("Tiết kết thúc không được trước tiết bắt đầu", 400);

  const diaDiem = String(input.diaDiem ?? "").trim();
  if (!diaDiem || diaDiem.length > 20 || !PLACE.test(diaDiem)) {
    throw new AppError("Địa điểm bắt buộc, tối đa 20 ký tự và không chứa ký tự đặc biệt", 400);
  }
  const phongHoc = String(input.phongHoc ?? "").trim() || null;
  if (phongHoc && (phongHoc.length > 50 || !PLACE.test(phongHoc))) {
    throw new AppError("Phòng học tối đa 50 ký tự và không chứa ký tự đặc biệt", 400);
  }

  const weeks = input.tuanHoc ?? [];
  if (!Array.isArray(weeks)) throw new AppError("tuanHoc phải là mảng số tuần", 400);
  const tuanHoc = [...new Set(weeks.map((w) => integer(w, 1, maxWeek, `Tuần học phải từ 1 đến ${maxWeek}`)))];
  tuanHoc.sort((a, b) => a - b);

  return { ngayTrongTuan, tietBatDau, tietKetThuc, diaDiem, phongHoc, tuanHoc };
}

const MAX_SESSIONS = 10;

/** Toàn bộ buổi học trong tuần của một lớp; các buổi không được đè lên nhau. */
export function cleanSessions(input: unknown, maxWeek: number): SessionInput[] {
  if (!Array.isArray(input) || input.length > MAX_SESSIONS) {
    throw new AppError(`lichHoc phải là mảng tối đa ${MAX_SESSIONS} buổi học`, 400);
  }
  const sessions = input.map((s) => cleanSession(s && typeof s === "object" ? s : {}, maxWeek));
  sessions.forEach((s, i) => {
    if (sessions.slice(0, i).some((earlier) => slotsOverlap(s, earlier))) {
      throw new AppError(`Hai buổi học của môn này trùng nhau: ${describeSlot(s)}`, 400);
    }
  });
  return sessions;
}

export function cleanSemester(code: string, input: Record<string, unknown>) {
  if (!/^\d{5}$/.test(code)) throw new AppError("Học kỳ phải gồm 5 chữ số, ví dụ 20261", 400);
  const ngayBatDau = String(input.ngayBatDau ?? "");
  const date = new Date(`${ngayBatDau}T00:00:00Z`);
  const isRealDate = /^\d{4}-\d{2}-\d{2}$/.test(ngayBatDau) && !Number.isNaN(date.getTime()) &&
    date.toISOString().startsWith(ngayBatDau);
  if (!isRealDate || date.getUTCDay() !== 1) {
    throw new AppError("ngayBatDau phải là ngày Thứ Hai của tuần 1 (YYYY-MM-DD)", 400);
  }
  const soTuan = integer(input.soTuan, 1, MAX_WEEKS, `soTuan phải từ 1 đến ${MAX_WEEKS}`);
  return { hocKy: code, ngayBatDau, soTuan };
}
