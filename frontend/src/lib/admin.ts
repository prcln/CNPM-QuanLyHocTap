import type { NewAccountInput } from '@/api/adminApi'

export const ROLE_LABEL: Record<string, string> = { SV: 'Sinh viên', GV: 'Giảng viên', AD: 'Quản trị viên' }

/** Kiểm tra form tạo tài khoản; trả về thông báo lỗi đầu tiên hoặc null. Backend vẫn là nơi quyết định. */
export function checkNewAccount(input: NewAccountInput): string | null {
  if (!/^[A-Za-z0-9_.-]{3,50}$/.test(input.username.trim())) {
    return "Tên đăng nhập gồm 3 đến 50 ký tự chữ, số, '_', '.', '-'"
  }
  if (input.password.length < 6 || input.password.length > 128) return 'Mật khẩu phải có từ 6 đến 128 ký tự'
  if (input.role === 'SV') {
    if (!/^\d{8}$/.test(input.masv?.trim() ?? '')) return 'Mã số sinh viên gồm đúng 8 chữ số'
    if (!input.hoten?.trim()) return 'Họ và tên không được để trống'
    if (input.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) return 'Email không đúng định dạng'
  }
  return null
}

/** Lọc danh sách trên trang đang xem theo tên đăng nhập và vai trò. */
export function filterAccounts<T extends { username: string; role: string }>(items: T[], keyword: string, role: string): T[] {
  const key = keyword.trim().toLowerCase()
  return items.filter((a) => (!role || a.role === role) && (!key || a.username.toLowerCase().includes(key)))
}
