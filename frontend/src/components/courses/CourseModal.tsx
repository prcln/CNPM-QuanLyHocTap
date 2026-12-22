import { useState } from 'react'
import { X, BookPlus, Edit3 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { apiClient } from '@/api/client'
import { DEFAULT_PROCESS_WEIGHT, processWeightError } from '@/lib/score.utils'
import { parseSessionDrafts, toSessionDrafts } from '@/lib/schedule'
import { SessionsEditor } from './SessionsEditor'
import type { Course, CourseStatus, DayOfWeek } from '@/types/student'

interface CourseModalProps {
  isOpen: boolean
  onClose: () => void
  /** `changes`: chỉ các trường người dùng đã sửa so với lúc mở form */
  onSubmit: (data: Omit<Course, 'id' | 'createdAt' | 'updatedAt'>, changes: Partial<Course>) => void
  initialData?: Course | null
  isSubmitting?: boolean
  /** Sinh viên nhập lịch cho môn của mình; danh mục học phần của AD không có lịch */
  canEditSessions?: boolean
}

const PRESET_COLORS = ['#0284c7', '#0ea5e9', '#06b6d4', '#0d9488', '#10b981', '#f59e0b', '#3b82f6']

const WEIGHT_PRESETS = [0.2, 0.3, 0.4, 0.5]

const DAYS: { label: string; value: DayOfWeek }[] = [
  { label: 'Thứ 2', value: 'Monday' },
  { label: 'Thứ 3', value: 'Tuesday' },
  { label: 'Thứ 4', value: 'Wednesday' },
  { label: 'Thứ 5', value: 'Thursday' },
  { label: 'Thứ 6', value: 'Friday' },
  { label: 'Thứ 7', value: 'Saturday' },
]

export function CourseModal(props: CourseModalProps) {
  if (!props.isOpen) return null
  // Guardrail 6: dùng key để khởi tạo state theo môn đang mở mà không gọi setState trong useEffect
  return <CourseModalForm key={props.initialData?.id ?? 'new'} {...props} />
}

function CourseModalForm({
  onClose,
  onSubmit,
  initialData,
  isSubmitting = false,
  canEditSessions = false,
}: CourseModalProps) {
  const isBackend = apiClient.getMode() === 'backend'
  const [code, setCode] = useState(initialData?.code ?? '')
  const [name, setName] = useState(initialData?.name ?? '')
  const [departmentCode, setDepartmentCode] = useState(initialData?.departmentCode || 'Trường CNTT & TT')
  const [credits, setCredits] = useState<number>(initialData?.credits ?? 3)
  const [tuitionCredits, setTuitionCredits] = useState<number>(
    initialData?.tuitionCredits ?? initialData?.credits ?? 3,
  )
  const [trongSoQt, setTrongSoQt] = useState<number>(initialData?.trongSoQt ?? DEFAULT_PROCESS_WEIGHT)
  const [isCompulsory, setIsCompulsory] = useState<boolean>(initialData?.isCompulsory ?? true)
  const [allocation, setAllocation] = useState(
    initialData?.allocation || `${initialData?.credits ?? 3}(2-1-0-6)`,
  )
  const [semester, setSemester] = useState(initialData?.semester ?? '20261')
  const [status, setStatus] = useState<CourseStatus>(initialData?.status ?? 'active')
  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>(initialData?.schedule.dayOfWeek ?? 'Monday')
  const [timeSlot, setTimeSlot] = useState(initialData?.schedule.timeSlot ?? '07:30 - 10:00')
  const [room, setRoom] = useState(initialData?.schedule.room ?? 'A2.10')
  const [sessions, setSessions] = useState(() => toSessionDrafts(initialData?.lichHoc ?? []))
  const [sessionError, setSessionError] = useState('')
  const [colorTag, setColorTag] = useState(initialData?.colorTag || '#3b82f6')
  const [description, setDescription] = useState(initialData?.description ?? '')

  // Sinh viên chỉ được sửa phần không dùng chung với người khác (server cũng chặn, trả 403)
  const lockClass = canEditSessions && Boolean(initialData?.isSharedClass)
  const lockCourse = canEditSessions && Boolean(initialData?.isSharedCourse)

  const handleCreditsChange = (val: number) => {
    setCredits(val)
    if (!initialData) {
      setTuitionCredits(val)
      setAllocation(`${val}(2-1-0-6)`)
    }
  }

  const normalizedWeight = Math.min(1, Math.max(0, Number.isFinite(trongSoQt) ? trongSoQt : DEFAULT_PROCESS_WEIGHT))

  // Môn cũ giữ nguyên trọng số thì vẫn sửa được các trường khác (server cũng xét như vậy)
  const weightUnchanged =
    !!initialData && initialData.trongSoQt === normalizedWeight && initialData.credits === credits && initialData.name === name.trim()
  const weightError = weightUnchanged ? null : processWeightError(normalizedWeight, Number(credits) || 3, name)

  const changedFields = (data: Partial<Course>): Partial<Course> => {
    const opened: Partial<Course> = {
      name: initialData?.name ?? '',
      departmentCode: initialData?.departmentCode || 'Trường CNTT & TT',
      credits: initialData?.credits ?? 3,
      tuitionCredits: initialData?.tuitionCredits ?? initialData?.credits ?? 3,
      trongSoQt: initialData?.trongSoQt ?? DEFAULT_PROCESS_WEIGHT,
      isCompulsory: initialData?.isCompulsory ?? true,
      allocation: initialData?.allocation || `${initialData?.credits ?? 3}(2-1-0-6)`,
      semester: initialData?.semester ?? '20261',
      description: initialData?.description ?? '',
    }
    const keys = Object.keys(opened) as (keyof Course)[]
    return {
      ...Object.fromEntries(keys.filter((k) => data[k] !== opened[k]).map((k) => [k, data[k]])),
      ...(data.lichHoc ? { lichHoc: data.lichHoc } : {}),
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.trim() || !name.trim() || weightError) return

    const lichHoc = parseSessionDrafts(sessions)
    if (typeof lichHoc === 'string') return setSessionError(lichHoc)
    setSessionError('')
    // Chỉ gửi khi có thay đổi: lớp có nhiều sinh viên không cho sửa lịch
    const sessionsChanged = JSON.stringify(lichHoc) !== JSON.stringify(initialData?.lichHoc ?? [])

    const data = {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      departmentCode: departmentCode.trim() || 'Trường CNTT & TT',
      credits: Number(credits) || 3,
      tuitionCredits: Number(tuitionCredits) || Number(credits) || 3,
      trongSoQt: Math.round(normalizedWeight * 100) / 100,
      isCompulsory,
      allocation: allocation.trim() || `${credits}(2-1-0-6)`,
      semester: semester.trim() || '20261',
      status,
      schedule: {
        dayOfWeek,
        timeSlot: timeSlot.trim() || '07:30 - 10:00',
        room: room.trim() || 'Online',
      },
      ...(canEditSessions && sessionsChanged ? { lichHoc } : {}),
      colorTag,
      description: description.trim(),
    }
    onSubmit(data, changedFields(data))
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
      <div className="relative w-full max-w-lg rounded-2xl border bg-card p-6 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center gap-2">
            {initialData ? (
              <Edit3 className="h-5 w-5 text-primary" />
            ) : (
              <BookPlus className="h-5 w-5 text-primary" />
            )}
            <h2 className="text-lg font-bold">
              {initialData ? 'Chỉnh sửa Học phần & Trọng số' : 'Thêm Học phần Mới'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          {lockCourse && (
            <p role="note" className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs">
              {lockClass
                ? 'Lớp này có sinh viên khác nên bạn chỉ xem được thông tin chung. Điểm của bạn vẫn nhập bình thường.'
                : 'Học phần này có sinh viên khác đang dùng nên không sửa được tên, tín chỉ. Bạn vẫn sửa được trọng số, học kỳ và lịch của lớp mình.'}
            </p>
          )}
          {/* Mã học phần & Tên học phần (Bắt buộc theo CSDL hoc_phan) */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-1 space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">Mã học phần *</label>
              <Input
                required
                placeholder="VD: IT3040"
                value={code}
                disabled={Boolean(initialData) && isBackend}
                title={initialData && isBackend ? 'Mã học phần của lớp đã tạo không thể thay đổi' : undefined}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>
            <div className="col-span-2 space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">Tên học phần *</label>
              <Input
                required
                placeholder="VD: Kỹ thuật phần mềm"
                value={name}
                disabled={lockCourse}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          </div>

          {/* Khoa/Viện quản lý (truong) */}
          <div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">Khoa / Viện quản lý</label>
              <Input
                placeholder="VD: Trường CNTT & TT"
                value={departmentCode}
                disabled={lockCourse}
                onChange={(e) => setDepartmentCode(e.target.value)}
              />
            </div>
          </div>

          {/* Tín chỉ học tập, Trọng số quá trình (lop_hoc.trongso_qt), Học kỳ */}
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">TC đào tạo *</label>
              <Input
                type="number"
                min={1}
                max={15}
                value={credits}
                disabled={lockCourse}
                onChange={(e) => handleCreditsChange(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">Học kỳ (5 số) *</label>
              <Input
                required
                pattern="\d{5}"
                title="Mã học kỳ gồm 5 chữ số, ví dụ 20261"
                placeholder="VD: 20261"
                value={semester}
                disabled={lockClass}
                onChange={(e) => setSemester(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">Trọng số QT (0..1) *</label>
              <Input
                type="number"
                min={0}
                max={1}
                step={0.05}
                value={trongSoQt}
                disabled={lockClass}
                onChange={(e) => setTrongSoQt(Number(e.target.value))}
              />
            </div>
          </div>

          {/* Nút chọn nhanh trọng số theo quy chế */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/25 px-3 py-2 text-xs">
            <span className="text-muted-foreground">
              Tỷ lệ điểm lớp:{' '}
              <strong className="text-foreground">
                {Math.round(normalizedWeight * 100)}% QT - {Math.round((1 - normalizedWeight) * 100)}% CK
              </strong>
            </span>
            <div className="flex items-center gap-1">
              {WEIGHT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={lockClass}
                  onClick={() => setTrongSoQt(preset)}
                  className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
                    Math.abs(normalizedWeight - preset) < 0.001
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-background border text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {Math.round(preset * 100)}/{Math.round((1 - preset) * 100)}
                </button>
              ))}
            </div>
            {weightError && (
              <p role="alert" className="w-full text-xs text-red-600 dark:text-red-400">
                {weightError}
              </p>
            )}
          </div>

          {/* Tín chỉ học phí, Phân bổ giờ học, Tính chất học phần */}
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">TC học phí</label>
              <Input
                type="number"
                min={1}
                max={15}
                value={tuitionCredits}
                disabled={lockCourse}
                onChange={(e) => setTuitionCredits(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">Phân bổ</label>
              <Input
                placeholder="3(2-1-0-6)"
                value={allocation}
                disabled={lockCourse}
                onChange={(e) => setAllocation(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">Tính chất</label>
              <select
                value={isCompulsory ? 'compulsory' : 'elective'}
                disabled={lockCourse}
                onChange={(e) => setIsCompulsory(e.target.value === 'compulsory')}
                className="w-full rounded-md border bg-background px-2 py-2 text-xs shadow-xs focus:ring-1 focus:ring-ring"
              >
                <option value="compulsory">Bắt buộc</option>
                <option value="elective">Tự chọn</option>
              </select>
            </div>
          </div>

          {canEditSessions && !lockClass && (
            <>
              <SessionsEditor value={sessions} onChange={setSessions} semester={semester} />
              {sessionError && (
                <p role="alert" className="text-xs text-destructive">
                  {sessionError}
                </p>
              )}
            </>
          )}

          {/* Trạng thái & Lịch học: chỉ dùng cho dữ liệu mock */}
          {!isBackend && (
            <>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Trạng thái</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as CourseStatus)}
                  className="w-full rounded-md border bg-background px-2 py-2 text-xs shadow-xs focus:ring-1 focus:ring-ring"
                >
                  <option value="active">Đang học (Active)</option>
                  <option value="upcoming">Sắp mở (Upcoming)</option>
                  <option value="completed">Đã hoàn thành</option>
                </select>
              </div>
              <div className="rounded-xl border p-3 bg-muted/30 space-y-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Lịch học & Phòng (Lớp học phần)
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-xs text-muted-foreground">Thứ</label>
                    <select
                      value={dayOfWeek}
                      onChange={(e) => setDayOfWeek(e.target.value as DayOfWeek)}
                      className="w-full rounded-md border bg-background px-2 py-1.5 text-xs shadow-xs"
                    >
                      {DAYS.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Ca học</label>
                    <Input
                      className="h-8 text-xs"
                      placeholder="07:30 - 10:00"
                      value={timeSlot}
                      onChange={(e) => setTimeSlot(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Phòng học</label>
                    <Input
                      className="h-8 text-xs"
                      placeholder="A2.10"
                      value={room}
                      onChange={(e) => setRoom(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Color tag */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-muted-foreground">Màu phân loại</label>
            <div className="flex items-center gap-2">
              {PRESET_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setColorTag(color)}
                  className={`h-6 w-6 rounded-full transition-transform ${
                    colorTag === color ? 'scale-125 ring-2 ring-primary ring-offset-2' : 'hover:scale-110'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">Mô tả / Đề cương tóm tắt</label>
            <textarea
              rows={2}
              className="w-full rounded-md border bg-background p-2 text-sm shadow-xs focus:ring-1 focus:ring-ring"
              placeholder="Tóm tắt đề cương, yêu cầu và nội dung học tập..."
              value={description}
              disabled={lockCourse}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? 'Đang lưu...'
                : initialData
                ? 'Cập nhật học phần'
                : 'Thêm học phần'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
