import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { authApi } from '@/api/authApi'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const FIELDS = [
  { key: 'current', label: 'Mật khẩu hiện tại', autoComplete: 'current-password' },
  { key: 'next', label: 'Mật khẩu mới', autoComplete: 'new-password' },
  { key: 'confirm', label: 'Xác nhận mật khẩu mới', autoComplete: 'new-password' },
] as const

export function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const [values, setValues] = useState({ current: '', next: '', confirm: '' })
  const [formError, setFormError] = useState<string | null>(null)
  const change = useMutation({ mutationFn: () => authApi.changePassword(values.current, values.next) })

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (values.next.length < 6) return setFormError('Mật khẩu mới cần ít nhất 6 ký tự')
    if (values.next !== values.confirm) return setFormError('Mật khẩu xác nhận không khớp')
    setFormError(null)
    change.mutate()
  }

  const error = formError || change.error?.message

  return (
    <div className="fixed inset-0 z-[60] flex h-screen items-center justify-center bg-black/50 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="change-password-title" className="w-full max-w-sm space-y-4 rounded-2xl border bg-card p-6 shadow-xl">
        <h2 id="change-password-title" className="text-lg font-bold">Đổi mật khẩu</h2>
        {change.isSuccess ? (
          <>
            <p className="text-sm text-muted-foreground">Đã đổi mật khẩu. Các phiên đăng nhập khác đã bị thu hồi.</p>
            <Button className="w-full" onClick={onClose}>Đóng</Button>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            {FIELDS.map((f) => (
              <div key={f.key} className="space-y-1.5">
                <Label htmlFor={`pw-${f.key}`}>{f.label}</Label>
                <Input
                  id={`pw-${f.key}`}
                  type="password"
                  required
                  autoComplete={f.autoComplete}
                  value={values[f.key]}
                  onChange={(e) => setValues((prev) => ({ ...prev, [f.key]: e.target.value }))}
                />
              </div>
            ))}
            {error && <p className="text-sm text-red-500" role="alert">{error}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" onClick={onClose}>Hủy</Button>
              <Button type="submit" disabled={change.isPending}>{change.isPending ? 'Đang lưu...' : 'Lưu'}</Button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
