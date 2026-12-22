import { useState, type FormEvent } from 'react'
import { Pencil, Plus, Trash2, X } from 'lucide-react'
import { apiClient } from '@/api/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { EmptyState, ErrorState, LoadingState, useConfirm, useToast } from '@/components/shared'
import { useSchedule, useScheduleClasses, useScheduleMutations, useSemesters } from '@/hooks/useSchedule'
import { dayName, formatWeeks, parseWeeks, placeLabel, type ScheduleSession, type Semester } from '@/lib/schedule'

const SELECT_CLASS =
  'h-8 w-full rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50'
const DAYS = [2, 3, 4, 5, 6, 7, 8]
const PERIODS = Array.from({ length: 12 }, (_, i) => i + 1)

export function ScheduleAdmin() {
  if (apiClient.getMode() === 'mock') {
    return <EmptyState title="Cần kết nối backend" description="Chỉ sửa được lịch học khi dùng dữ liệu thật." />
  }
  return <AdminPanel />
}

function AdminPanel() {
  const { toast } = useToast()
  const confirm = useConfirm()
  const { removeSession } = useScheduleMutations()
  const { data: sessions, isLoading, error, refetch } = useSchedule('AD')
  const { data: semesters = [] } = useSemesters()
  // undefined = đóng, null = thêm mới
  const [editing, setEditing] = useState<ScheduleSession | null | undefined>(undefined)

  const remove = async (s: ScheduleSession) => {
    const ok = await confirm({
      title: 'Xóa buổi học',
      description: `Xóa buổi ${dayName(s.ngayTrongTuan)}, tiết ${s.tietBatDau}-${s.tietKetThuc} của lớp ${s.malop} (${s.mahp})?`,
      confirmText: 'Xóa',
      variant: 'danger',
    })
    if (!ok) return
    try {
      await removeSession.mutateAsync(s.malichhoc)
      toast.success('Đã xóa buổi học')
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  if (isLoading) return <LoadingState type="spinner" />
  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />

  return (
    <div className="space-y-6">
      <SemesterSettings semesters={semesters} />

      <div className="rounded-2xl border bg-card">
        <div className="flex items-center justify-between border-b p-4">
          <h3 className="text-sm font-bold">Buổi học của các lớp</h3>
          <Button size="sm" className="gap-1.5" onClick={() => setEditing(null)}>
            <Plus className="h-4 w-4" />
            Thêm buổi học
          </Button>
        </div>
        <ul className="divide-y">
          {sessions?.map((s) => (
            <li key={s.malichhoc} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {s.malop} · {s.mahp} {s.tenHocPhan}
                </p>
                <p className="text-xs text-muted-foreground">
                  Kỳ {s.hocKy} · {dayName(s.ngayTrongTuan)}, tiết {s.tietBatDau}-{s.tietKetThuc} · {placeLabel(s)} ·
                  Tuần: {formatWeeks(s.tuanHoc)}
                </p>
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" aria-label={`Sửa buổi ${s.malop}`} onClick={() => setEditing(s)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" aria-label={`Xóa buổi ${s.malop}`} onClick={() => remove(s)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {editing !== undefined && (
        <SessionForm session={editing ?? undefined} onClose={() => setEditing(undefined)} />
      )}
    </div>
  )
}

function SemesterSettings({ semesters }: { semesters: Semester[] }) {
  const { toast } = useToast()
  const { saveSemester } = useScheduleMutations()
  // null = chưa sửa, đang hiện học kỳ mới nhất
  const [draft, setDraft] = useState<Semester | null>(null)
  const value = draft ?? semesters[semesters.length - 1] ?? { hocKy: '', ngayBatDau: '', soTuan: 20 }

  const change = (patch: Partial<Semester>) => {
    const next = { ...value, ...patch }
    // Gõ mã học kỳ đã có thì nạp cấu hình của nó
    setDraft((patch.hocKy && semesters.find((s) => s.hocKy === patch.hocKy)) || next)
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    try {
      await saveSemester.mutateAsync(value)
      toast.success(`Đã lưu học kỳ ${value.hocKy}`)
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-3 rounded-2xl border bg-card p-4">
      <div className="space-y-1.5">
        <Label htmlFor="semester-code">Học kỳ</Label>
        <Input
          id="semester-code"
          className="w-28"
          required
          pattern="\d{5}"
          placeholder="20261"
          value={value.hocKy}
          onChange={(e) => change({ hocKy: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="semester-start">Thứ Hai của tuần 1</Label>
        <Input
          id="semester-start"
          type="date"
          required
          value={value.ngayBatDau}
          onChange={(e) => change({ ngayBatDau: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="semester-weeks">Số tuần</Label>
        <Input
          id="semester-weeks"
          type="number"
          className="w-24"
          required
          min={1}
          max={30}
          value={value.soTuan}
          onChange={(e) => change({ soTuan: Number(e.target.value) })}
        />
      </div>
      <Button type="submit" variant="outline" disabled={saveSemester.isPending}>
        Lưu học kỳ
      </Button>
    </form>
  )
}

function SessionForm({ session, onClose }: { session?: ScheduleSession; onClose: () => void }) {
  const { toast } = useToast()
  const { saveSession } = useScheduleMutations()
  const { data: classes = [] } = useScheduleClasses()
  const [malh, setMalh] = useState(session ? String(session.malh) : '')
  const [day, setDay] = useState(session?.ngayTrongTuan ?? 2)
  const [from, setFrom] = useState(session?.tietBatDau ?? 1)
  const [to, setTo] = useState(session?.tietKetThuc ?? 3)
  const [building, setBuilding] = useState(session?.diaDiem ?? '')
  const [room, setRoom] = useState(session?.phongHoc ?? '')
  const [weeks, setWeeks] = useState(session?.tuanHoc.length ? formatWeeks(session.tuanHoc) : '')
  const [error, setError] = useState('')

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const tuanHoc = parseWeeks(weeks)
    if (!tuanHoc) return setError('Tuần học viết dạng "1-8, 10", từ 1 đến 30')
    if (to < from) return setError('Tiết kết thúc không được trước tiết bắt đầu')
    try {
      await saveSession.mutateAsync({
        malichhoc: session?.malichhoc,
        malh: Number(malh),
        input: { ngayTrongTuan: day, tietBatDau: from, tietKetThuc: to, diaDiem: building, phongHoc: room, tuanHoc },
      })
      toast.success(session ? 'Đã cập nhật buổi học' : 'Đã thêm buổi học')
      onClose()
    } catch (err) {
      // Giữ form để sửa, ví dụ khi trùng lịch
      setError((err as Error).message)
    }
  }

  const periodSelect = (id: string, label: string, value: number, onChange: (v: number) => void) => (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <select id={id} className={SELECT_CLASS} value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {PERIODS.map((p) => (
          <option key={p} value={p}>
            Tiết {p}
          </option>
        ))}
      </select>
    </div>
  )

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="session-form-title"
        className="max-h-[90vh] w-full max-w-md space-y-4 overflow-auto rounded-2xl border bg-card p-5 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <h2 id="session-form-title" className="text-lg font-semibold">
            {session ? 'Sửa buổi học' : 'Thêm buổi học'}
          </h2>
          <Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label="Đóng">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="session-class">Lớp học</Label>
          <select
            id="session-class"
            className={SELECT_CLASS}
            required
            disabled={Boolean(session)}
            value={malh}
            onChange={(e) => setMalh(e.target.value)}
          >
            <option value="">Chọn lớp</option>
            {classes.map((c) => (
              <option key={c.malh} value={c.malh}>
                {c.malop} · {c.mahp.trim()} {c.tenHocPhan} ({c.loai}, kỳ {c.hocKy})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="session-day">Thứ</Label>
            <select id="session-day" className={SELECT_CLASS} value={day} onChange={(e) => setDay(Number(e.target.value))}>
              {DAYS.map((d) => (
                <option key={d} value={d}>
                  {dayName(d)}
                </option>
              ))}
            </select>
          </div>
          {periodSelect('session-from', 'Bắt đầu', from, setFrom)}
          {periodSelect('session-to', 'Kết thúc', to, setTo)}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="session-building">Địa điểm</Label>
            <Input
              id="session-building"
              required
              maxLength={20}
              placeholder="D3-5"
              value={building}
              onChange={(e) => setBuilding(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="session-room">Phòng (có thể trống)</Label>
            <Input id="session-room" maxLength={50} placeholder="D3-5-201" value={room} onChange={(e) => setRoom(e.target.value)} />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="session-weeks">Tuần học</Label>
          <Input
            id="session-weeks"
            placeholder="Để trống = mọi tuần, ví dụ: 1-8, 10"
            value={weeks}
            onChange={(e) => setWeeks(e.target.value)}
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" disabled={saveSession.isPending}>
            {saveSession.isPending ? 'Đang lưu...' : 'Lưu'}
          </Button>
        </div>
      </form>
    </div>
  )
}
