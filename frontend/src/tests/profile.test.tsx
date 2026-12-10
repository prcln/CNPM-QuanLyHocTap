import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '../context/AuthContext'
import { ToastProvider } from '../components/shared'
import { ProfileSetting } from '../components/profile/ProfileSetting'
import { calculateAge, formatBirthDateVi } from '../lib/profile.utils'
import { apiClient } from '../api/client'
import { mockDb } from '../api/mockDb'
import { setSimulatedLatency } from '../lib/latency'

beforeEach(() => {
  apiClient.setMode('mock')
  setSimulatedLatency(0)
  mockDb.resetAll()
})

afterEach(() => {
  mockDb.resetAll()
})

describe('Profile utilities & MockDb parity', () => {
  it('tính tuổi chính xác trước và sau sinh nhật trong năm', () => {
    expect(calculateAge('2003-05-15', new Date('2026-05-14T12:00:00Z'))).toBe(22)
    expect(calculateAge('2003-05-15', new Date('2026-05-15T12:00:00Z'))).toBe(23)
    expect(calculateAge(null)).toBeNull()
    expect(calculateAge('invalid')).toBeNull()
    expect(formatBirthDateVi('2003-05-15')).toBe('15/05/2003')
  })

  it('cập nhật các trường hồ sơ được phép và giữ CPA đồng bộ theo bảng điểm', () => {
    const initial = mockDb.getProfile()
    expect(initial.masv).toBe(20210001)
    expect(initial.cpa).toBe(mockDb.getCpa().cpa)

    const updated = mockDb.updateProfile({
      hoten: 'Nguyễn Văn An (K68)',
      ngaySinh: '2005-08-20',
      khoa: 68,
      lop: 'K68 - CNPM 02',
      chuongTrinh: 'Kỹ sư Tài năng CNPM',
      truong: 'Trường CNTT & TT - ĐHBK Hà Nội',
      trangThai: 'Đang học',
    })

    expect(updated.hoten).toBe('Nguyễn Văn An (K68)')
    expect(updated.ngaySinh).toBe('2005-08-20')
    expect(updated.khoa).toBe(68)
    expect(updated.lop).toBe('K68 - CNPM 02')
    expect(updated.masv).toBe(20210001)

    expect(() => mockDb.updateProfile({ hoten: '   ' })).toThrow(/Họ và tên/)
    expect(() => mockDb.updateProfile({ email: 'not-an-email' })).toThrow(/email/)
  })
})

describe('ProfileSetting component', () => {
  it('hiển thị họ tên, tuổi, khóa, MSSV, CPA và biểu mẫu chỉnh sửa tài khoản', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <ProfileSetting />
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>,
    )

    await waitFor(() => {
      expect(screen.getByText('Hồ Sơ Sinh Viên & Cài Đặt Tài Khoản')).toBeTruthy()
      expect(screen.getByText('Nguyễn Văn An')).toBeTruthy()
    })

    expect(screen.getByText(/MSSV: 20210001/)).toBeTruthy()
    expect(screen.getAllByText(/Khóa K66/).length).toBeGreaterThan(0)
    expect(screen.getByText(/15\/05\/2003/)).toBeTruthy()
    expect(screen.getByLabelText(/Họ và tên sinh viên/)).toBeTruthy()
    expect(screen.getByText('Lưu thay đổi hồ sơ')).toBeTruthy()
    expect(screen.getByText('Đổi Mật Khẩu Tài Khoản')).toBeTruthy()
  })
})
