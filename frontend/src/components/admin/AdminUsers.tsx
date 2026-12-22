import { useState, type FormEvent } from 'react'
import { KeyRound, Search, Trash2, UserPlus, Users, X } from 'lucide-react'
import type { AdminAccount, NewAccountInput } from '@/api/adminApi'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { EmptyState, ErrorState, LoadingState, useConfirm, useToast } from '@/components/shared'
import { useAuth } from '@/hooks/useAuth'
import { useAdminAccountMutations, useAdminAccounts } from '@/hooks/useAdminAccounts'
import { checkNewAccount, filterAccounts, ROLE_LABEL } from '@/lib/admin'

const SELECT_CLASS =
  'h-8 rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

const EMPTY: NewAccountInput = { username: '', password: '', role: 'SV', masv: '', hoten: '', email: '' }

/** UC005: quản trị viên thêm, đổi vai trò, đặt lại mật khẩu và xóa tài khoản người dùng. */
export function AdminUsers() {
  const { toast } = useToast()
  const confirm = useConfirm()
  const { user } = useAuth()
  const { create, update, remove } = useAdminAccountMutations()
  const [page, setPage] = useState(1)
  const { data, isLoading, error, refetch, isFetching } = useAdminAccounts(page)
  const [keyword, setKeyword] = useState('')
  const [role, setRole] = useState('')
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState<NewAccountInput>(EMPTY)
  const [formError, setFormError] = useState('')

  const items = filterAccounts(data?.items ?? [], keyword, role)
  const fail = (err: unknown) => toast.error((err as Error).message)
  const set = (patch: Partial<NewAccountInput>) => setForm((f) => ({ ...f, ...patch }))

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const problem = checkNewAccount(form)
    if (problem) return setFormError(problem)
    const input: NewAccountInput =
      form.role === 'SV'
        ? { ...form, username: form.username.trim(), masv: form.masv?.trim(), hoten: form.hoten?.trim(), email: form.email?.trim() || undefined }
        : { username: form.username.trim(), password: form.password, role: 'AD' }
    try {
      await create.mutateAsync(input)
      toast.success('Đã tạo tài khoản')
      setCreating(false)
      setForm(EMPTY)
      setFormError('')
    } catch (err) {
      setFormError((err as Error).message)
    }
  }

  const resetPassword = async (account: AdminAccount) => {
    const password = window.prompt(`Mật khẩu mới cho ${account.username} (6 đến 128 ký tự):`)
    if (password === null) return
    if (password.length < 6 || password.length > 128) return fail(new Error('Mật khẩu phải có từ 6 đến 128 ký tự'))
    try {
      await update.mutateAsync({ matk: account.matk, patch: { password } })
      toast.success('Đã đặt lại mật khẩu, mọi phiên đăng nhập cũ bị thu hồi')
    } catch (err) {
      fail(err)
    }
  }

  const changeRole = async (account: AdminAccount, next: 'SV' | 'AD') => {
    const ok = await confirm({
      title: 'Đổi vai trò',
      description: `Đổi ${account.username} từ ${ROLE_LABEL[account.role]} sang ${ROLE_LABEL[next]}? Mọi phiên đăng nhập cũ sẽ bị thu hồi.`,
      confirmText: 'Đổi vai trò',
    })
    if (!ok) return
    try {
      await update.mutateAsync({ matk: account.matk, patch: { role: next } })
      toast.success('Đã đổi vai trò')
    } catch (err) {
      fail(err)
    }
  }

  const removeAccount = async (account: AdminAccount) => {
    const ok = await confirm({
      title: 'Xóa tài khoản',
      description: `Xóa tài khoản "${account.username}"? Người này sẽ không đăng nhập được nữa.`,
      confirmText: 'Xóa',
      variant: 'danger',
    })
    if (!ok) return
    try {
      await remove.mutateAsync(account.matk)
      toast.success('Đã xóa tài khoản')
    } catch (err) {
      fail(err)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Quản trị người dùng</h1>
          <p className="text-sm text-muted-foreground">Thêm, đổi vai trò, đặt lại mật khẩu và xóa tài khoản.</p>
        </div>
        <Button onClick={() => setCreating(true)} className="gap-1.5">
          <UserPlus className="h-4 w-4" />
          Thêm tài khoản
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-56 flex-1">
          <Search className="absolute left-2.5 top-2 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Tìm tài khoản"
            placeholder="Tìm theo tên đăng nhập (trang đang xem)"
            className="pl-8"
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>
        <select aria-label="Lọc theo vai trò" className={SELECT_CLASS} value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">Mọi vai trò</option>
          <option value="SV">Sinh viên</option>
          <option value="AD">Quản trị viên</option>
        </select>
      </div>

      {isLoading ? (
        <LoadingState type="spinner" />
      ) : error ? (
        <ErrorState message={(error as Error).message} onRetry={() => refetch()} isRetrying={isFetching} />
      ) : !items.length ? (
        <EmptyState icon={Users} title="Không có tài khoản phù hợp" description="Thử từ khóa khác hoặc bỏ bộ lọc vai trò." />
      ) : (
        <ul className="divide-y rounded-2xl border bg-card">
          {items.map((a) => {
            const isSelf = a.matk === user?.matk
            return (
              <li key={a.matk} className="flex flex-wrap items-center gap-3 p-3 sm:px-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {a.username}
                    {isSelf && <span className="ml-2 text-xs text-muted-foreground">(bạn)</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {ROLE_LABEL[a.role] ?? a.role}
                    {a.createdAt ? ` · tạo ${new Date(a.createdAt).toLocaleDateString('vi-VN')}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {(a.role === 'SV' || a.role === 'AD') && (
                    <select
                      aria-label={`Vai trò của ${a.username}`}
                      className={SELECT_CLASS}
                      value={a.role}
                      disabled={isSelf}
                      title={isSelf ? 'Không tự đổi vai trò của mình' : 'Đổi vai trò'}
                      onChange={(e) => changeRole(a, e.target.value as 'SV' | 'AD')}
                    >
                      <option value="SV">Sinh viên</option>
                      <option value="AD">Quản trị viên</option>
                    </select>
                  )}
                  <Button variant="ghost" size="icon" aria-label={`Đặt lại mật khẩu ${a.username}`} title="Đặt lại mật khẩu" onClick={() => resetPassword(a)}>
                    <KeyRound className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" aria-label={`Xóa ${a.username}`} title={isSelf ? 'Không tự xóa tài khoản của mình' : 'Xóa'} disabled={isSelf} onClick={() => removeAccount(a)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Trước
          </Button>
          <span>
            Trang {data.page}/{data.totalPages} · {data.total} tài khoản
          </span>
          <Button variant="outline" size="sm" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>
            Sau
          </Button>
        </div>
      )}

      {creating && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="account-form-title" className="w-full max-w-md space-y-4 rounded-2xl border bg-card p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 id="account-form-title" className="text-lg font-semibold">Thêm tài khoản</h2>
              <Button type="button" variant="ghost" size="icon" aria-label="Đóng" onClick={() => { setCreating(false); setFormError('') }}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="acc-role">Vai trò</Label>
              <select id="acc-role" className={SELECT_CLASS} value={form.role} onChange={(e) => set({ role: e.target.value as 'SV' | 'AD' })}>
                <option value="SV">Sinh viên</option>
                <option value="AD">Quản trị viên</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="acc-username">Tên đăng nhập</Label>
              <Input id="acc-username" value={form.username} maxLength={50} onChange={(e) => set({ username: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="acc-password">Mật khẩu</Label>
              <Input id="acc-password" type="password" autoComplete="new-password" value={form.password} onChange={(e) => set({ password: e.target.value })} />
            </div>
            {form.role === 'SV' && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="acc-masv">Mã số sinh viên (8 chữ số)</Label>
                  <Input id="acc-masv" inputMode="numeric" maxLength={8} value={form.masv} onChange={(e) => set({ masv: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="acc-hoten">Họ và tên</Label>
                  <Input id="acc-hoten" maxLength={255} value={form.hoten} onChange={(e) => set({ hoten: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="acc-email">Email (không bắt buộc)</Label>
                  <Input id="acc-email" type="email" value={form.email} onChange={(e) => set({ email: e.target.value })} />
                </div>
              </>
            )}
            {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => { setCreating(false); setFormError('') }} disabled={create.isPending}>Hủy</Button>
              <Button type="submit" disabled={create.isPending}>{create.isPending ? 'Đang lưu...' : 'Tạo tài khoản'}</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
