import { AppError } from "./response.utils.js";

export const ROLES = ["SV", "GV", "AD"] as const;
export type Role = (typeof ROLES)[number];

type Body = Record<string, unknown>;

export function parseRole(raw: unknown): Role {
  if (typeof raw === "string" && (ROLES as readonly string[]).includes(raw)) return raw as Role;
  throw new AppError("Vai trò (role) chỉ nhận SV, GV hoặc AD", 400);
}

/** Số nguyên dương, tùy chọn đúng `digits` chữ số (MSSV: 8). */
export function parseId(raw: unknown, label: string, digits?: number): number {
  const str = typeof raw === "number" ? String(raw) : typeof raw === "string" ? raw.trim() : "";
  const ok = digits ? new RegExp(`^\\d{${digits}}$`).test(str) : /^\d{1,9}$/.test(str) && Number(str) > 0;
  if (!ok) {
    throw new AppError(digits ? `${label} phải gồm đúng ${digits} chữ số` : `${label} phải là số nguyên dương`, 400);
  }
  return Number(str);
}

export function parseUsername(raw: unknown): string {
  const username = typeof raw === "string" ? raw.trim() : "";
  if (username.length < 3 || username.length > 50 || !/^[A-Za-z0-9_.-]+$/.test(username)) {
    throw new AppError("Tên đăng nhập gồm 3..50 ký tự chữ, số, '_', '.', '-'", 400);
  }
  return username;
}

export function parsePassword(raw: unknown): string {
  if (typeof raw !== "string" || raw.length < 6 || raw.length > 128) {
    throw new AppError("Mật khẩu phải có từ 6 đến 128 ký tự", 400);
  }
  return raw;
}

function text(raw: unknown, label: string, max: number, nullable: boolean): string | null {
  if (raw === null || raw === "") {
    if (nullable) return null;
    throw new AppError(`${label} không được để trống`, 400);
  }
  if (typeof raw !== "string" || !raw.trim() || raw.trim().length > max) {
    throw new AppError(`${label} phải là chuỗi không rỗng, tối đa ${max} ký tự`, 400);
  }
  return raw.trim();
}

function email(raw: unknown): string | null {
  const value = text(raw, "Email", 255, true);
  if (value !== null && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    throw new AppError("Địa chỉ email không đúng định dạng", 400);
  }
  return value;
}

function khoa(raw: unknown): number | null {
  if (raw === null || raw === "") return null;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > 150) throw new AppError("Khóa (khoa) phải là số nguyên từ 1 đến 150", 400);
  return n;
}

export interface StudentInput {
  masv?: number;
  matk?: number;
  hoten?: string;
  gioiTinh?: string | null;
  email?: string | null;
  chuong_trinh?: string | null;
  truong?: string | null;
  lop?: string | null;
  khoa?: number | null;
  trangThai?: string | null;
}

/** Chỉ các cột được phép; khóa lạ (cpa, deletedAt...) bị bỏ qua. `masv`, `matk` chỉ nhận khi tạo. */
export function parseStudentInput(body: Body, mode: "create" | "update"): StudentInput {
  const out: StudentInput = {};
  const create = mode === "create";
  if (create) {
    out.masv = parseId(body.masv, "Mã số sinh viên (masv)", 8);
    out.matk = parseId(body.matk, "Mã tài khoản (matk)");
  }
  if (create || body.hoten !== undefined) out.hoten = text(body.hoten, "Họ tên", 255, false)!;
  if (body.gioiTinh !== undefined) out.gioiTinh = text(body.gioiTinh, "Giới tính", 15, true);
  if (body.email !== undefined) out.email = email(body.email);
  const chuongTrinh = body.chuong_trinh ?? body.chuongTrinh;
  if (chuongTrinh !== undefined) out.chuong_trinh = text(chuongTrinh, "Chương trình", 255, true);
  if (body.truong !== undefined) out.truong = text(body.truong, "Trường", 255, true);
  if (body.lop !== undefined) out.lop = text(body.lop, "Lớp", 255, true);
  if (body.khoa !== undefined) out.khoa = khoa(body.khoa);
  if (body.trangThai !== undefined) out.trangThai = text(body.trangThai, "Trạng thái", 255, true);
  return out;
}

export interface LecturerInput {
  magv?: number;
  matk?: number;
  hoten?: string;
  gioiTinh?: string | null;
  email?: string | null;
  truong?: string | null;
}

export function parseLecturerInput(body: Body, mode: "create" | "update"): LecturerInput {
  const out: LecturerInput = {};
  const create = mode === "create";
  if (create) {
    out.magv = parseId(body.magv, "Mã giảng viên (magv)");
    out.matk = parseId(body.matk, "Mã tài khoản (matk)");
  }
  if (create || body.hoten !== undefined) out.hoten = text(body.hoten, "Họ tên", 255, false)!;
  if (body.gioiTinh !== undefined) out.gioiTinh = text(body.gioiTinh, "Giới tính", 15, true);
  if (body.email !== undefined) out.email = email(body.email);
  if (body.truong !== undefined) out.truong = text(body.truong, "Trường", 255, true);
  return out;
}
