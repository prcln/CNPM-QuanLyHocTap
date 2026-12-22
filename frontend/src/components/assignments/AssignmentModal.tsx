import { useState } from 'react'
import { X, CheckSquare, Edit3, Globe2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCourses } from '@/hooks/useCourses'
import { useReminderSettings } from '@/hooks/useNotifications'
import {
  DEFAULT_TIMEZONE,
  parseDeadlineInput,
  toDatetimeLocalInTimezone,
} from '@/lib/deadline.utils'
import type { Assignment, AssignmentPriority, AssignmentStatus } from '@/types/student'

interface AssignmentModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: Omit<Assignment, 'id' | 'createdAt'>) => void
  initialData?: Assignment | null
  isSubmitting?: boolean
}

export function AssignmentModal(props: AssignmentModalProps) {
  if (!props.isOpen) return null
  // Guardrail 6: dùng key để khởi tạo state theo bài tập đang mở, không gọi setState đồng bộ trong useEffect
  return <AssignmentModalForm key={props.initialData?.id ?? 'new'} {...props} />
}

function defaultDueInTimezone(timezone: string): string {
  const fiveDaysAhead = new Date(Date.now() + 5 * 86400000)
  const local = toDatetimeLocalInTimezone(fiveDaysAhead, timezone)
  return local ? `${local.slice(0, 10)}T23:59` : ''
}

function AssignmentModalForm({
  onClose,
  onSubmit,
  initialData,
  isSubmitting = false,
}: AssignmentModalProps) {
  const { data: courses } = useCourses()
  const { data: reminderSettings } = useReminderSettings()
  const timezone = reminderSettings?.timezone ?? DEFAULT_TIMEZONE

  const [classId, setClassId] = useState(initialData?.classId || courses?.[0]?.id || '')
  const [title, setTitle] = useState(initialData?.title ?? '')
  const [description, setDescription] = useState(initialData?.description ?? '')
  const [dueDate, setDueDate] = useState(() =>
    initialData?.dueDate
      ? toDatetimeLocalInTimezone(initialData.dueDate, timezone)
      : defaultDueInTimezone(timezone),
  )
  const [priority, setPriority] = useState<AssignmentPriority>(initialData?.priority ?? 'medium')
  const [status, setStatus] = useState<AssignmentStatus>(initialData?.status ?? 'pending')
  const [estimatedHours, setEstimatedHours] = useState<number>(initialData?.estimatedHours ?? 3)

  const selectedClassId = classId || courses?.[0]?.id || ''
  const hasClasses = Boolean(courses && courses.length > 0)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !selectedClassId) return

    const parsedUtc = parseDeadlineInput(dueDate, timezone)

    onSubmit({
      classId: selectedClassId,
      title: title.trim(),
      description: description.trim(),
      dueDate: parsedUtc ? parsedUtc.toISOString() : dueDate,
      timezone,
      priority,
      status,
      estimatedHours: Number(estimatedHours) || 2,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
      <div className="relative w-full max-w-md rounded-2xl border bg-card p-6 shadow-xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center gap-2">
            {initialData ? (
              <Edit3 className="h-5 w-5 text-primary" />
            ) : (
              <CheckSquare className="h-5 w-5 text-primary" />
            )}
            <h2 className="text-lg font-bold">
              {initialData ? 'Chỉnh sửa Nhiệm vụ' : 'Thêm Bài tập / Deadline'}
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

        {!hasClasses && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
            Bạn cần tham gia hoặc thêm ít nhất một lớp học phần trước khi tạo bài tập.
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          {/* Class select */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">Thuộc lớp học phần *</label>
            <select
              required
              disabled={!hasClasses}
              value={selectedClassId}
              onChange={(e) => setClassId(e.target.value)}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm shadow-xs focus:ring-1 focus:ring-ring"
            >
              {courses?.map((c) => (
                <option key={c.id} value={c.id}>
                  [{c.code}] {c.name} {c.classCode ? `(Lớp ${c.classCode})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Title */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">Tên bài tập / Nhiệm vụ *</label>
            <Input
              required
              placeholder="VD: Viết tài liệu SRS đặc tả yêu cầu"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          {/* Due date & Estimated hours */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">Hạn nộp (Deadline) *</label>
              <Input
                type="datetime-local"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">Thời gian dự kiến (giờ)</label>
              <Input
                type="number"
                min={0.5}
                max={500}
                step={0.5}
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Globe2 className="h-3.5 w-3.5 text-primary shrink-0" />
            <span>
              Múi giờ áp dụng: <strong className="text-foreground">{timezone}</strong> (có thể đổi ở biểu tượng chuông thông báo)
            </span>
          </div>

          {/* Priority & Status */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">Mức độ ưu tiên</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as AssignmentPriority)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm shadow-xs"
              >
                <option value="high">🔴 Cao (High)</option>
                <option value="medium">🟡 Trung bình (Medium)</option>
                <option value="low">🟢 Thấp (Low)</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">Trạng thái cá nhân</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AssignmentStatus)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm shadow-xs"
              >
                <option value="pending">Chưa làm</option>
                <option value="in_progress">Đang làm</option>
                <option value="completed">Đã hoàn thành</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">Ghi chú / Hướng dẫn</label>
            <textarea
              rows={3}
              className="w-full rounded-md border bg-background p-2 text-sm shadow-xs focus:ring-1 focus:ring-ring"
              placeholder="Ghi chú chi tiết yêu cầu bài nộp..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting || !hasClasses}>
              {isSubmitting
                ? 'Đang lưu...'
                : initialData
                ? 'Cập nhật nhiệm vụ'
                : 'Thêm nhiệm vụ'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
