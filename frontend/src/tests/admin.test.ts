import { describe, expect, it } from 'vitest'
import { checkNewAccount, filterAccounts } from '@/lib/admin'

describe('checkNewAccount', () => {
  const sv = { username: 'sv_20240001', password: 'matkhau1', role: 'SV' as const, masv: '20240001', hoten: 'Nguyễn An' }

  it('nhận tài khoản sinh viên và quản trị viên hợp lệ', () => {
    expect(checkNewAccount(sv)).toBeNull()
    expect(checkNewAccount({ username: 'admin2', password: 'matkhau1', role: 'AD' })).toBeNull()
  })

  it('từ chối tên đăng nhập, mật khẩu, MSSV, họ tên, email sai', () => {
    expect(checkNewAccount({ ...sv, username: 'a b' })).toContain('Tên đăng nhập')
    expect(checkNewAccount({ ...sv, password: '123' })).toContain('Mật khẩu')
    expect(checkNewAccount({ ...sv, masv: '123' })).toContain('8 chữ số')
    expect(checkNewAccount({ ...sv, hoten: '  ' })).toContain('Họ và tên')
    expect(checkNewAccount({ ...sv, email: 'sai' })).toContain('Email')
  })

  it('quản trị viên không cần MSSV hay họ tên', () => {
    expect(checkNewAccount({ username: 'admin3', password: 'matkhau1', role: 'AD', masv: 'x' })).toBeNull()
  })
})

describe('filterAccounts', () => {
  const list = [
    { username: 'admin', role: 'AD' },
    { username: 'sv_1', role: 'SV' },
    { username: 'sv_2', role: 'SV' },
  ]
  it('lọc theo từ khóa và vai trò, không phân biệt hoa thường', () => {
    expect(filterAccounts(list, 'SV_', '')).toHaveLength(2)
    expect(filterAccounts(list, '', 'AD')).toEqual([{ username: 'admin', role: 'AD' }])
    expect(filterAccounts(list, 'sv_2', 'SV')).toHaveLength(1)
    expect(filterAccounts(list, 'khong', '')).toHaveLength(0)
  })
})
