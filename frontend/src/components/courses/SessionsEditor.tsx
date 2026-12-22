import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useSemesters } from '@/hooks/useSchedule'
import { dayName, type SessionDraft } from '@/lib/schedule'

const SELECT_CLASS = 'h-8 w-full rounded-md border bg-background px-2 text-xs shadow-xs focus:ring-1 focus:ring-ring'
const DAYS = [2, 3, 4, 5, 6, 7, 8]
const PERIODS = Array.from({ length: 12 }, (_, i) => i + 1)
const MAX_SESSIONS = 10

interface SessionsEditorProps {
  value: SessionDraft[]
  onChange: (drafts: SessionDraft[]) => void
  semester: string
}

/** Các buổi học trong tuần của một môn. */
export function SessionsEditor({ value, onChange, semester }: SessionsEditorProps) {
  const { data: semesters } = useSemesters()
  const hasNoStartDate =
    value.length > 0 && /^\d{5}$/.test(semester) && semesters && !semesters.some((s) => s.hocKy === semester)

  const change = (key: number, patch: Partial<SessionDraft>) =>
    onChange(value.map((s) => (s.key === key ? { ...s, ...patch } : s)))

  const add = () =>
    onChange([
      ...value,
      {
        key: Math.max(-1, ...value.map((s) => s.key)) + 1,
        ngayTrongTuan: 2,
        tietBatDau: 1,
        tietKetThuc: 3,
        diaDiem: '',
        phongHoc: '',
        tuan: '',
      },
    ])

  return (
    <fieldset className="space-y-3 rounded-xl border bg-muted/30 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-muted-foreground">Lịch học (không bắt buộc)</span>
        <Button type="button" variant="outline" size="sm" onClick={add} disabled={value.length >= MAX_SESSIONS}>
          <Plus className="h-3.5 w-3.5" /> Thêm buổi học
        </Button>
      </div>

      {value.map((s, index) => {
        const label = (name: string) => `${name} (buổi ${index + 1})`
        const period = (field: 'tietBatDau' | 'tietKetThuc', text: string) => (
          <label className="space-y-1 text-xs text-muted-foreground">
            {text}
            <select
              aria-label={label(text)}
              className={SELECT_CLASS}
              value={s[field]}
              onChange={(e) => change(s.key, { [field]: Number(e.target.value) })}
            >
              {PERIODS.map((p) => (
                <option key={p} value={p}>
                  Tiết {p}
                </option>
              ))}
            </select>
          </label>
        )
        return (
          <div key={s.key} className="space-y-2 rounded-lg border bg-card p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Buổi {index + 1}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                aria-label={`Xóa buổi ${index + 1}`}
                onClick={() => onChange(value.filter((x) => x.key !== s.key))}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1 text-xs text-muted-foreground">
                Thứ
                <select
                  aria-label={label('Thứ')}
                  className={SELECT_CLASS}
                  value={s.ngayTrongTuan}
                  onChange={(e) => change(s.key, { ngayTrongTuan: Number(e.target.value) })}
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>
                      {dayName(d)}
                    </option>
                  ))}
                </select>
              </label>
              {period('tietBatDau', 'Từ tiết')}
              {period('tietKetThuc', 'Đến tiết')}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1 text-xs text-muted-foreground">
                Địa điểm *
                <Input
                  required
                  aria-label={label('Địa điểm')}
                  className="h-8 text-xs"
                  maxLength={20}
                  placeholder="D3-5"
                  value={s.diaDiem}
                  onChange={(e) => change(s.key, { diaDiem: e.target.value })}
                />
              </label>
              <label className="space-y-1 text-xs text-muted-foreground">
                Phòng
                <Input
                  aria-label={label('Phòng')}
                  className="h-8 text-xs"
                  maxLength={50}
                  placeholder="D3-5-201"
                  value={s.phongHoc}
                  onChange={(e) => change(s.key, { phongHoc: e.target.value })}
                />
              </label>
              <label className="space-y-1 text-xs text-muted-foreground">
                Tuần học
                <Input
                  aria-label={label('Tuần học')}
                  className="h-8 text-xs"
                  placeholder="Mọi tuần"
                  title='Để trống = mọi tuần, ví dụ "1-8, 10"'
                  value={s.tuan}
                  onChange={(e) => change(s.key, { tuan: e.target.value })}
                />
              </label>
            </div>
          </div>
        )
      })}

      {hasNoStartDate && (
        <p className="text-xs text-amber-700 dark:text-amber-400">
          Học kỳ {semester} chưa có ngày bắt đầu nên lịch được lưu nhưng chưa hiện trên Thời khóa biểu.
        </p>
      )}
    </fieldset>
  )
}
