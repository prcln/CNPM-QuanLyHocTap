import type { StudentProfile } from '@/types/student'

/**
 * Tính số tuổi chính xác theo ngày sinh `YYYY-MM-DD` đối chiếu với `referenceDate`.
 */
export function calculateAge(
  ngaySinh?: string | null,
  referenceDate: Date = new Date(),
): number | null {
  if (!ngaySinh) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ngaySinh.trim())
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const birth = new Date(Date.UTC(year, month - 1, day))
  if (
    birth.getUTCFullYear() !== year ||
    birth.getUTCMonth() !== month - 1 ||
    birth.getUTCDate() !== day
  ) {
    return null
  }

  let age = referenceDate.getFullYear() - year
  const monthDiff = referenceDate.getMonth() + 1 - month
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getDate() < day)) {
    age -= 1
  }
  return age >= 0 ? age : null
}

export function formatBirthDateVi(ngaySinh?: string | null): string {
  if (!ngaySinh) return 'Chưa cập nhật'
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ngaySinh.trim())
  if (!match) return ngaySinh
  return `${match[3]}/${match[2]}/${match[1]}`
}

export function adaptStudentProfileRaw(
  raw: Record<string, unknown>,
  fallbackUsername = 'sv_20210001',
): StudentProfile {
  const rawKhoa = raw.khoa
  const khoa =
    rawKhoa !== null && rawKhoa !== undefined && rawKhoa !== '' && Number.isFinite(Number(rawKhoa))
      ? Number(rawKhoa)
      : null

  return {
    masv: Number(raw.masv ?? 0),
    matk: raw.matk !== undefined ? Number(raw.matk) : undefined,
    username: String(raw.username || fallbackUsername),
    hoten: String(raw.hoten ?? ''),
    ngaySinh:
      typeof (raw.ngaySinh ?? raw.ngay_sinh) === 'string' && String(raw.ngaySinh ?? raw.ngay_sinh).trim()
        ? String(raw.ngaySinh ?? raw.ngay_sinh).trim().slice(0, 10)
        : null,
    gioiTinh: String(raw.gioiTinh ?? raw.gioi_tinh ?? ''),
    email: String(raw.email ?? ''),
    khoa,
    lop: String(raw.lop ?? ''),
    chuongTrinh: String(raw.chuongTrinh ?? raw.chuong_trinh ?? ''),
    truong: String(raw.truong ?? ''),
    trangThai: String(raw.trangThai ?? raw.trang_thai ?? 'Đang học'),
    cpa: Number(raw.cpa ?? 0) || 0,
    gpa10: Number(raw.gpa10 ?? 0) || 0,
    totalCredits: Number(raw.totalCredits ?? 0) || 0,
    totalAccumulatedCredits: Number(raw.totalAccumulatedCredits ?? 0) || 0,
    failedCredits: Number(raw.failedCredits ?? 0) || 0,
    standing: typeof raw.standing === 'string' ? raw.standing : null,
  }
}
