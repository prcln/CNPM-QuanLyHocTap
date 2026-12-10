/**
 * Quy ước xử lý hạn nộp (Deadline) và Múi giờ (Timezone) dùng chung cho Backend & Frontend (FR-08, FR-09).
 * File này không phụ thuộc thư viện ngoài để cả server và trình duyệt cùng import trực tiếp.
 */

export const DEFAULT_TIMEZONE = "Asia/Ho_Chi_Minh";

export const SUPPORTED_TIMEZONES = [
  { value: "Asia/Ho_Chi_Minh", label: "Việt Nam (GMT+7)" },
  { value: "Asia/Singapore", label: "Singapore (GMT+8)" },
  { value: "Asia/Tokyo", label: "Tokyo (GMT+9)" },
  { value: "UTC", label: "Quốc tế (UTC+0)" },
  { value: "Europe/London", label: "London (GMT+0/+1)" },
  { value: "America/New_York", label: "New York (GMT-5/-4)" },
] as const;

export const DEFAULT_REMINDER_LEAD_HOURS = [72, 24, 3] as const;

export type AssignmentProgressStatus = "pending" | "in_progress" | "completed";
export type AssignmentPriorityLevel = "low" | "medium" | "high";

export function isValidTimezone(tz: unknown): tz is string {
  if (typeof tz !== "string" || !tz.trim()) return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz.trim() });
    return true;
  } catch {
    return false;
  }
}

export function resolveTimezone(tz?: string | null): string {
  return tz && isValidTimezone(tz) ? tz.trim() : DEFAULT_TIMEZONE;
}

/** Đọc các thành phần năm-tháng-ngày-giờ-phút của một mốc UTC khi chiếu sang `timeZone`. */
function getZonedParts(date: Date, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: resolveTimezone(timeZone),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const map: Record<string, string> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== "literal") map[part.type] = part.value;
  }
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour === "24" ? "0" : map.hour),
    minute: Number(map.minute),
    second: Number(map.second),
  };
}

/**
 * Chuyển chuỗi hạn nộp người dùng nhập sang `Date` (UTC chuẩn):
 * - Nếu chuỗi đã có offset (`Z` hoặc `+07:00`), giữ đúng mốc tức thời UTC.
 * - Nếu chuỗi dạng `YYYY-MM-DDTHH:mm` hoặc `YYYY-MM-DD` (ô datetime-local), hiểu theo `timeZone` đã chọn.
 */
export function parseDeadlineInput(
  raw: string | Date | null | undefined,
  timeZone: string = DEFAULT_TIMEZONE,
): Date | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (raw instanceof Date) {
    return Number.isNaN(raw.getTime()) ? null : raw;
  }
  const str = String(raw).trim();
  if (!str) return null;

  // Chuỗi ISO đã có Z hoặc offset +/-HH:MM
  if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(str)) {
    const parsed = new Date(str);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  // Chuỗi cục bộ: YYYY-MM-DD hoặc YYYY-MM-DDTHH:mm(:ss)
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(str);
  if (!match) {
    const fallback = new Date(str);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = match[4] !== undefined ? Number(match[4]) : 23;
  const minute = match[5] !== undefined ? Number(match[5]) : 59;
  const second = match[6] !== undefined ? Number(match[6]) : 0;

  const tz = resolveTimezone(timeZone);
  const desiredUtcGuess = Date.UTC(year, month - 1, day, hour, minute, second);
  const zonedAtGuess = getZonedParts(new Date(desiredUtcGuess), tz);
  const zonedAsUtc = Date.UTC(
    zonedAtGuess.year,
    zonedAtGuess.month - 1,
    zonedAtGuess.day,
    zonedAtGuess.hour,
    zonedAtGuess.minute,
    zonedAtGuess.second,
  );
  const offsetMs = zonedAsUtc - desiredUtcGuess;
  return new Date(desiredUtcGuess - offsetMs);
}

const pad2 = (n: number) => String(n).padStart(2, "0");

/** Định dạng mốc UTC thành `YYYY-MM-DDTHH:mm` theo `timeZone` cho ô `<input type="datetime-local">`. */
export function toDatetimeLocalInTimezone(
  raw: string | Date | null | undefined,
  timeZone: string = DEFAULT_TIMEZONE,
): string {
  const date = raw instanceof Date ? raw : raw ? new Date(raw) : null;
  if (!date || Number.isNaN(date.getTime())) return "";
  const p = getZonedParts(date, timeZone);
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}T${pad2(p.hour)}:${pad2(p.minute)}`;
}

/** Định dạng mốc UTC sang chuỗi hiển thị `dd/MM/yyyy HH:mm` nhất quán theo `timeZone`. */
export function formatDeadlineInTimezone(
  raw: string | Date | null | undefined,
  timeZone: string = DEFAULT_TIMEZONE,
): string {
  const date = raw instanceof Date ? raw : raw ? new Date(raw) : null;
  if (!date || Number.isNaN(date.getTime())) return "Chưa đặt hạn";
  const p = getZonedParts(date, timeZone);
  return `${pad2(p.day)}/${pad2(p.month)}/${p.year} ${pad2(p.hour)}:${pad2(p.minute)}`;
}

export interface DeadlineEvaluation {
  isCompleted: boolean;
  isOverdue: boolean;
  isUrgent: boolean;
  remainingHours: number | null;
  remainingDays: number | null;
}

/**
 * Đánh giá hạn nộp tại thời điểm `nowMs` mà không làm mất trạng thái `pending` / `in_progress`.
 */
export function evaluateDeadlineState(
  rawDeadline: string | Date | null | undefined,
  status: AssignmentProgressStatus,
  nowMs: number = Date.now(),
): DeadlineEvaluation {
  const isCompleted = status === "completed";
  if (!rawDeadline) {
    return { isCompleted, isOverdue: false, isUrgent: false, remainingHours: null, remainingDays: null };
  }
  const dueMs = rawDeadline instanceof Date ? rawDeadline.getTime() : new Date(rawDeadline).getTime();
  if (Number.isNaN(dueMs)) {
    return { isCompleted, isOverdue: false, isUrgent: false, remainingHours: null, remainingDays: null };
  }
  const diffMs = dueMs - nowMs;
  const remainingHours = Math.round(diffMs / 3600000);
  const remainingDays = Math.ceil(diffMs / 86400000);

  if (isCompleted) {
    return { isCompleted: true, isOverdue: false, isUrgent: false, remainingHours, remainingDays };
  }
  if (diffMs < 0) {
    return { isCompleted: false, isOverdue: true, isUrgent: true, remainingHours, remainingDays };
  }
  return {
    isCompleted: false,
    isOverdue: false,
    isUrgent: diffMs <= 3 * 86400000,
    remainingHours,
    remainingDays,
  };
}
