import { apiClient } from './client'
import { sleep } from '@/lib/latency'
import type { AuthUser, LoginCredentials, RegisterCredentials, AuthLoginResponse } from '@/types/auth'

export interface DemoAccount {
  username: string
  password: string
  role: 'SV' | 'GV' | 'AD'
  roleLabel: string
  fullName: string
  badgeColor: string
  subtitle: string
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    username: 'sv_20210001',
    password: '123456',
    role: 'SV',
    roleLabel: 'Sinh Viên',
    fullName: 'Nguyễn Văn An',
    badgeColor: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-300 dark:border-sky-800',
    subtitle: 'MSSV: 20210001 • K66 - CNPM 01',
  },
  {
    username: 'gv_huong',
    password: '123456',
    role: 'GV',
    roleLabel: 'Giảng Viên',
    fullName: 'TS. Nguyễn Thu Hường',
    badgeColor: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800',
    subtitle: 'Mã GV: GV082 • BM Công Nghệ Phần Mềm',
  },
  {
    username: 'admin',
    password: 'admin123',
    role: 'AD',
    roleLabel: 'Quản Trị Viên',
    fullName: 'Quản Trị Viên Hệ Thống',
    badgeColor: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-300 dark:border-amber-800',
    subtitle: 'Root Admin • Toàn quyền hệ thống',
  },
]

const MOCK_PROFILES: Record<string, Partial<AuthUser>> = {
  sv_20210001: {
    fullName: 'Nguyễn Văn An',
    studentId: '20210001',
    email: 'an.nv210001@sis.hust.edu.vn',
    faculty: 'Trường Công Nghệ Thông Tin & Truyền Thông',
  },
  gv_huong: {
    fullName: 'TS. Nguyễn Thu Hường',
    lecturerId: 'GV082',
    email: 'huong.nt@soict.hust.edu.vn',
    faculty: 'Bộ môn Công Nghệ Phần Mềm - SOICT',
  },
  admin: {
    fullName: 'Quản Trị Viên Hệ Thống',
    email: 'admin@hust.edu.vn',
    faculty: 'Phòng Đào Tạo & CNTT',
  },
}

type Account = Pick<AuthLoginResponse['account'], 'matk' | 'username' | 'role' | 'createdAt'>

/** Dựng AuthUser từ tài khoản; hồ sơ sinh viên lấy từ máy chủ, không gán MSSV mặc định. */
async function buildUser(account: Account): Promise<AuthUser> {
  const extra = MOCK_PROFILES[account.username] || {}
  const user: AuthUser = {
    matk: account.matk,
    username: account.username,
    role: account.role,
    fullName: extra.fullName || account.username,
    studentId: extra.studentId,
    lecturerId: extra.lecturerId,
    email: extra.email,
    faculty: extra.faculty,
    createdAt: account.createdAt,
  }
  if (account.role !== 'SV') return user
  try {
    const { data } = await apiClient.request<{ data: { masv: number; hoten: string; email?: string; truong?: string } }>('/students/me')
    return {
      ...user,
      studentId: String(data.masv),
      fullName: data.hoten,
      email: data.email || user.email,
      faculty: data.truong || user.faculty,
    }
  } catch {
    return user
  }
}

export const authApi = {
  login: async (credentials: LoginCredentials): Promise<{ user: AuthUser; accessToken: string }> => {
    const isBackend = apiClient.getMode() === 'backend'

    if (isBackend) {
      try {
        const response = await apiClient.request<AuthLoginResponse>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            username: credentials.username.trim(),
            password: credentials.password,
          }),
        })

        apiClient.setToken(response.accessToken)
        return { user: await buildUser(response.account), accessToken: response.accessToken }
      } catch (err: any) {
        // Do not silently fallback to mock on backend error
        if (err.message && err.message.includes('Failed to fetch')) {
          throw new Error('Không thể kết nối đến máy chủ Backend (http://localhost:3000). Vui lòng kiểm tra server hoặc chuyển sang chế độ Mock.')
        }
        throw err
      }
    }

    // Mock Mode fallback
    await sleep(400)
    const match = DEMO_ACCOUNTS.find(
      (acc) => acc.username === credentials.username.trim() && acc.password === credentials.password
    )

    if (!match) {
      throw new Error('Tài khoản hoặc mật khẩu không chính xác. Hãy thử tài khoản mẫu bên dưới!')
    }

    const extra = MOCK_PROFILES[match.username] || {}
    const mockUser: AuthUser = {
      matk: match.role === 'AD' ? 1 : match.role === 'GV' ? 2 : 3,
      username: match.username,
      role: match.role,
      fullName: match.fullName,
      studentId: extra.studentId,
      lecturerId: extra.lecturerId,
      email: extra.email,
      faculty: extra.faculty,
    }

    const mockToken = `mock-jwt-token-${match.role.toLowerCase()}-${Date.now()}`
    apiClient.setToken(mockToken)

    return { user: mockUser, accessToken: mockToken }
  },

  register: async (data: RegisterCredentials): Promise<{ user: AuthUser; accessToken: string }> => {
    const response = await apiClient.request<AuthLoginResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    })
    apiClient.setToken(response.accessToken)
    return { user: await buildUser(response.account), accessToken: response.accessToken }
  },

  changePassword: async (currentPassword: string, newPassword: string): Promise<void> => {
    if (apiClient.getMode() !== 'backend') {
      await sleep(300)
      if (!currentPassword.trim()) throw new Error('Vui lòng nhập mật khẩu hiện tại')
      if (newPassword.length < 6) throw new Error('Mật khẩu mới cần ít nhất 6 ký tự')
      return
    }
    const response = await apiClient.request<AuthLoginResponse>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    })
    apiClient.setToken(response.accessToken)
  },

  logout: async (): Promise<void> => {
    if (apiClient.getMode() === 'backend') {
      try {
        await apiClient.request('/auth/logout', { method: 'POST' })
      } catch (err) {
        console.warn('Backend logout error (safe to ignore):', err)
      }
    }
    apiClient.setToken(null)
  },

  getMe: async (): Promise<AuthUser | null> => {
    const token = apiClient.getToken()
    if (!token) return null

    if (apiClient.getMode() === 'backend') {
      try {
        const { data } = await apiClient.request<{ data: Account }>('/auth/me')
        return await buildUser(data)
      } catch {
        // Fallback
      }
    }
    return null
  },
}
