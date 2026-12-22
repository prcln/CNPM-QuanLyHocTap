import { Fragment, useState } from 'react'
import {
  X,
  Calendar,
  Clock,
  MapPin,
  GraduationCap,
  Calculator,
  Save,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Info,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { useUpdateGradeRecord } from '@/hooks/useGrades'
import { useToast } from '@/components/shared'
import {
  computeCourseGrade,
  isValidScore,
  DEFAULT_PROCESS_WEIGHT,
  failComponentBelow,
  isThesisCourse,
  GRADE_SCALE,
  SCORE_STEP,
} from '@/lib/score.utils'
import type { Course, GradeRecord } from '@/types/student'

const DAY_LABELS: Record<string, string> = {
  Monday: 'Thứ 2',
  Tuesday: 'Thứ 3',
  Wednesday: 'Thứ 4',
  Thursday: 'Thứ 5',
  Friday: 'Thứ 6',
  Saturday: 'Thứ 7',
  Sunday: 'Chủ Nhật',
}

interface CourseGradeDetailModalProps {
  isOpen: boolean
  onClose: () => void
  course: Course | null
  grade?: GradeRecord | null
  onNavigateToGrades?: () => void
}

export function CourseGradeDetailModal(props: CourseGradeDetailModalProps) {
  const { isOpen, course } = props
  if (!isOpen || !course) return null
  // key: mỗi lần mở một lớp khác là một form mới, không cần đồng bộ state bằng effect (Guardrail 6)
  return <GradeForm key={course.id} {...props} course={course} />
}

const parseScore = (text: string): number | null => (text.trim() === '' ? null : Number(text))

function GradeForm({
  onClose,
  course,
  grade,
  onNavigateToGrades,
}: CourseGradeDetailModalProps & { course: Course }) {
  const { toast } = useToast()
  const updateGradeMutation = useUpdateGradeRecord()
  const slots = course.sessions ?? [course.schedule]

  const [qtText, setQtText] = useState(grade?.diemQt?.toString() ?? '')
  const [ckText, setCkText] = useState(grade?.diemCk?.toString() ?? '')

  // Trọng số thuộc về lớp học, sinh viên không đổi được ở đây
  const trongSoQt = grade?.trongSoQt ?? course.trongSoQt ?? DEFAULT_PROCESS_WEIGHT
  const diemQt = parseScore(qtText)
  const diemCk = parseScore(ckText)
  const isValid = [diemQt, diemCk].every((score) => score === null || isValidScore(score))
  const calculated = computeCourseGrade(isValid ? diemQt : null, isValid ? diemCk : null, trongSoQt, course.name)
  const failBelow = failComponentBelow(course.name)
  const hasLowComponent = [diemQt, diemCk].some((score) => score !== null && score < failBelow)

  const handleSave = () => {
    updateGradeMutation.mutate(
      { classId: course.id, scores: { diemQt, diemCk } },
      {
        onSuccess: () => {
          toast.success(`Đã cập nhật điểm học phần "${course.name}" thành công!`)
          onClose()
        },
        onError: (error) => {
          toast.error(error.message || 'Cập nhật điểm thất bại. Vui lòng thử lại.')
        },
      },
    )
  }

  const getBadgeStyle = (letter: string) => {
    if (letter.startsWith('A')) return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
    if (letter.startsWith('B')) return 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/30'
    if (letter.startsWith('C')) return 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30'
    if (letter.startsWith('D')) return 'bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/30'
    return 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/30'
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
      <div className="relative w-full max-w-2xl rounded-2xl border bg-card p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between border-b pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="font-mono text-xs font-bold bg-muted/60">
                {course.code}
              </Badge>
              <Badge
                variant={
                  course.status === 'active'
                    ? 'default'
                    : course.status === 'upcoming'
                    ? 'secondary'
                    : 'outline'
                }
                className="text-xs"
              >
                {course.status === 'active'
                  ? 'Đang học'
                  : course.status === 'upcoming'
                  ? 'Sắp mở'
                  : 'Đã hoàn thành'}
              </Badge>
              <span className="text-xs text-muted-foreground">• {course.credits} Tín chỉ</span>
            </div>
            <h2 className="text-xl font-bold text-foreground leading-tight">{course.name}</h2>
            <p className="text-xs text-muted-foreground flex items-center gap-2">
              <span>Đơn vị: {course.departmentCode || 'Trường CNTT&TT'}</span>
              <span>•</span>
              <span>Học kỳ: {course.semester}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Live Grade Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border bg-gradient-to-br from-primary/5 to-primary/10 p-3 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Tổng kết hệ 10
            </span>
            <div className="text-2xl font-black text-primary">
              {calculated.score10?.toFixed(1) ?? '-'}
              <span className="text-xs font-normal text-muted-foreground">/10</span>
            </div>
            <div className="text-[11px] text-muted-foreground">
              QT: {diemQt ?? '-'} | CK: {diemCk ?? '-'}
            </div>
          </div>

          <div className="rounded-xl border p-3 space-y-1 bg-card">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Điểm chữ
            </span>
            <div>
              <Badge className={`text-base font-extrabold px-2.5 py-0.5 border ${getBadgeStyle(calculated.letter)}`}>
                {calculated.letter}
              </Badge>
            </div>
            <div className="text-[11px] text-muted-foreground">
              {calculated.score10 === null ? 'Chưa đủ điểm' : calculated.passed ? 'Đạt' : 'Chưa đạt'}
            </div>
          </div>

          <div className="rounded-xl border p-3 space-y-1 bg-card">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Thang 4 (GPA)
            </span>
            <div className="text-2xl font-black text-foreground">
              {calculated.gpa4?.toFixed(1) ?? '-'}
              <span className="text-xs font-normal text-muted-foreground">/4.0</span>
            </div>
            <div className="text-[11px] text-muted-foreground">Quy đổi chuẩn HUST</div>
          </div>

          <div
            className={`rounded-xl border p-3 space-y-1 ${
              calculated.score10 === null
                ? 'bg-muted/40 text-muted-foreground'
                : calculated.passed
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                : 'bg-red-500/10 border-red-500/20 text-red-700 dark:text-red-400'
            }`}
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider">Kết quả học phần</span>
            <div className="flex items-center gap-1.5 text-base font-bold">
              {calculated.passed ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
              {calculated.score10 === null ? 'Chưa tính' : calculated.passed ? 'Đạt học phần' : 'Học lại'}
            </div>
            <div className="text-[11px] opacity-90">
              {calculated.score10 === null
                ? 'Thiếu đầu điểm, không tính GPA'
                : hasLowComponent
                ? `Điểm liệt (< ${failBelow})`
                : calculated.passed
                ? 'Tích lũy tín chỉ'
                : isThesisCourse(course.name)
                ? 'Đồ án tốt nghiệp phải đạt từ C'
                : 'Điểm tổng kết < 4.0'}
            </div>
          </div>
        </div>

        {/* Form nhập điểm quá trình & cuối kỳ */}
        <div className="rounded-xl border p-4 bg-muted/20 space-y-4">
          <div className="flex items-center justify-between border-b pb-2">
            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-primary" />
              <h3 className="font-semibold text-sm">Nhập điểm quá trình & cuối kỳ</h3>
            </div>
            <span className="text-xs text-muted-foreground">
              Trọng số của lớp: {Math.round(trongSoQt * 100)}% QT - {Math.round((1 - trongSoQt) * 100)}% CK
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 'grade-qt', label: 'Điểm quá trình', value: qtText, set: setQtText },
              { id: 'grade-ck', label: 'Điểm cuối kỳ', value: ckText, set: setCkText },
            ].map((field) => (
              <div key={field.id} className="space-y-1.5">
                <label htmlFor={field.id} className="text-xs font-semibold text-foreground">
                  {field.label}
                </label>
                <Input
                  id={field.id}
                  type="number"
                  step={SCORE_STEP}
                  min="0"
                  max="10"
                  value={field.value}
                  placeholder="Chưa có"
                  onChange={(e) => field.set(e.target.value)}
                  className="font-mono text-center font-bold text-sm h-9"
                />
              </div>
            ))}
          </div>

          {!isValid && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-400">
              Điểm phải từ 0 đến 10, bước {SCORE_STEP}.
            </p>
          )}
        </div>

        {/* Course Schedule Info */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs border rounded-xl p-3 bg-card text-muted-foreground">
          {slots.length === 0 && <span className="col-span-full">Chưa xếp lịch học</span>}
          {slots.map((slot) => (
            <Fragment key={`${slot.dayOfWeek}-${slot.timeSlot}-${slot.room}`}>
              <div className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>Thứ: {DAY_LABELS[slot.dayOfWeek] || slot.dayOfWeek}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>Ca: {slot.timeSlot}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>Phòng: {slot.room}</span>
              </div>
            </Fragment>
          ))}
          {course.description && (
            <div className="col-span-full pt-2 border-t text-xs italic text-muted-foreground/90">
              {course.description}
            </div>
          )}
        </div>

        {/* Quy chế quy đổi HUST */}
        <div className="flex items-start gap-2 rounded-xl bg-blue-500/10 p-3 text-xs text-blue-900 dark:text-blue-300">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
          <div className="space-y-0.5">
            <span className="font-semibold">Quy định tính điểm ĐHBK Hà Nội (HUST):</span>
            <p className="text-[11px] opacity-90 leading-relaxed">
              Điểm học phần = QT × trọng số + CK × (1 − trọng số), làm tròn 1 chữ số. Một đầu điểm dưới {failBelow} là điểm liệt (F). Thang điểm chữ (từ mức điểm):{' '}
              {GRADE_SCALE.map((g) => `${g.letter} ≥ ${g.min10}`).join(', ')}, F &lt; 4.
            </p>
          </div>
        </div>

        {/* Actions Footer */}
        <div className="flex items-center justify-between pt-3 border-t">
          {onNavigateToGrades ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onClose()
                onNavigateToGrades()
              }}
              className="text-xs text-muted-foreground hover:text-foreground gap-1.5"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Xem toàn bộ Bảng điểm & GPA</span>
              <ArrowRight className="h-3 w-3" />
            </Button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={updateGradeMutation.isPending}>
              Hủy
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              disabled={updateGradeMutation.isPending || !isValid || (!grade && diemQt === null && diemCk === null)}
              className="gap-1.5"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{updateGradeMutation.isPending ? 'Đang lưu...' : 'Lưu điểm học phần'}</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
