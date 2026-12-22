import { apiClient } from './client'

export type AccountRole = 'SV' | 'GV' | 'AD'

export interface AdminAccount {
  matk: number
  username: string
  role: AccountRole
  createdAt?: string | null
}

export interface AccountPage {
  items: AdminAccount[]
  total: number
  page: number
  totalPages: number
}

export interface NewAccountInput {
  username: string
  password: string
  role: 'SV' | 'AD'
  /** Chỉ gửi khi role là SV */
  masv?: string
  hoten?: string
  email?: string
}

export interface AccountPatch {
  password?: string
  role?: 'SV' | 'AD'
}

// Quản trị người dùng chỉ có ở backend thật; chế độ mock không có tài khoản để quản trị
const requireBackend = () => {
  if (apiClient.getMode() !== 'backend') {
    throw new Error('Quản trị người dùng cần kết nối máy chủ thật, chế độ dữ liệu mẫu không hỗ trợ.')
  }
}

export const adminApi = {
  list: async (page: number, signal?: AbortSignal): Promise<AccountPage> => {
    requireBackend()
    const res = await apiClient.request<{
      data: AdminAccount[]
      pagination?: { total: number; page: number; totalPages: number }
    }>(`/accounts?page=${page}&limit=20`, { signal })
    return {
      items: res.data,
      total: res.pagination?.total ?? res.data.length,
      page: res.pagination?.page ?? page,
      totalPages: res.pagination?.totalPages ?? 1,
    }
  },

  create: async (input: NewAccountInput) => {
    requireBackend()
    await apiClient.request('/accounts', { method: 'POST', body: JSON.stringify(input) })
  },

  update: async (matk: number, patch: AccountPatch) => {
    requireBackend()
    await apiClient.request(`/accounts/${matk}`, { method: 'PUT', body: JSON.stringify(patch) })
  },

  remove: async (matk: number) => {
    requireBackend()
    await apiClient.request(`/accounts/${matk}`, { method: 'DELETE' })
  },
}
