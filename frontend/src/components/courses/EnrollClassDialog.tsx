import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { LoadingState, ErrorState, useToast } from '@/components/shared'
import { useOpenClasses, useEnrollment } from '@/hooks/useClassEnrollment'

interface EnrollClassDialogProps {
  isOpen: boolean
  onClose: () => void
  enrolledIds: Set<string>
}

export function EnrollClassDialog({ isOpen, onClose, enrolledIds }: EnrollClassDialogProps) {
  const [search, setSearch] = useState('')
  const { data, isLoading, error, refetch } = useOpenClasses(isOpen)
  const { register } = useEnrollment()
  const { toast } = useToast()

  if (!isOpen) return null

  const q = search.trim().toLowerCase()
  const classes = (data ?? []).filter(
    (c) => !enrolledIds.has(c.id) && [c.code, c.name, c.classCode ?? ''].some((v) => v.toLowerCase().includes(q)),
  )

  return (
    <div role="dialog" aria-modal="true" aria-label="Đăng ký lớp" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="flex max-h-[80vh] w-full max-w-lg flex-col gap-3 rounded-xl border bg-card p-4 shadow-lg">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">Đăng ký lớp</h3>
          <Button variant="ghost" size="sm" onClick={onClose}>Đóng</Button>
        </div>
        <Input placeholder="Tìm theo mã lớp, mã học phần, tên..." value={search} onChange={(e) => setSearch(e.target.value)} />

        {isLoading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState onRetry={() => refetch()} />
        ) : classes.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Không còn lớp nào phù hợp.</p>
        ) : (
          <ul className="divide-y overflow-y-auto">
            {classes.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <div>
                  <div className="font-medium">{c.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {c.code} • Mã lớp {c.classCode} • {c.classType} • HK {c.semester}
                  </div>
                </div>
                <Button
                  size="sm"
                  disabled={register.isPending}
                  onClick={() =>
                    register.mutate(c.malh!, {
                      onSuccess: () => toast.success(`Đã đăng ký lớp ${c.classCode}.`),
                      onError: (err) => toast.error(err.message || 'Đăng ký lớp thất bại.'),
                    })
                  }
                >
                  Đăng ký
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
