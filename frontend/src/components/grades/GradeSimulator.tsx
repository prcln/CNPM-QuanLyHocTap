import { useState, useMemo, useCallback } from 'react'
import {
  useLegacyTable as useReactTable,
  getCoreRowModel,
  type LegacyColumnDef as ColumnDef,
} from '@tanstack/react-table/legacy'
import { flexRender } from '@tanstack/react-table'
import {
  Calculator,
  RotateCcw,
  Plus,
  Trash2,
  Award,
  TrendingUp,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  AlertTriangle,
  Filter,
  Target,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { LoadingState, ErrorState, EmptyState, useToast } from '@/components/shared'
import { useGrades } from '@/hooks/useGrades'
import { useCourses } from '@/hooks/useCourses'
import {
  buildSimulationRows,
  calculateSimulationImpact,
  calculateRequiredFinalScore,
  getAcademicStanding,
  HUST_LETTER_TARGETS,
} from '@/lib/score.utils'
import type {
  GradeOverride,
  CustomSimulatedCourse,
  SimulationRow,
} from '@/types/student'

interface GradeSimulatorProps {
  onSwitchToRealGrades?: () => void
}

const WEIGHT_OPTIONS = [
  { value: 0.2, label: '20% - 80%' },
  { value: 0.3, label: '30% - 70%' },
  { value: 0.4, label: '40% - 60%' },
  { value: 0.5, label: '50% - 50%' },
  { value: 0.6, label: '60% - 40%' },
]

const clampScore = (raw: string): number => {
  const parsed = parseFloat(raw)
  if (Number.isNaN(parsed)) return 0
  return Math.round(Math.max(0, Math.min(10, parsed)) * 10) / 10
}

export function GradeSimulator({ onSwitchToRealGrades }: GradeSimulatorProps) {
  const { toast } = useToast()
  const { data: grades = [], isLoading: gradesLoading, error: gradesError, refetch } = useGrades()
  const { data: courses = [], isLoading: coursesLoading } = useCourses()

  // Pure ephemeral local state — strictly never persisted to DB or real grades cache
  const [overrides, setOverrides] = useState<Record<string, GradeOverride>>({})
  const [customCourses, setCustomCourses] = useState<CustomSimulatedCourse[]>([])
  const [selectedSemester, setSelectedSemester] = useState<string>('all')
  const [selectedCourseKey, setSelectedCourseKey] = useState<string>('all')

  // Quick Add Custom Hypothetical Course state
  const [isAddingCustom, setIsAddingCustom] = useState(false)
  const [newCourseForm, setNewCourseForm] = useState({
    code: '',
    name: '',
    semester: '',
    credits: 3,
    trongSoQt: 0.4,
    diemQt: 8.0,
    diemCk: 8.0,
  })

  // Target Final Score Helper state
  const [targetHelperCourseKey, setTargetHelperCourseKey] = useState<string>('')
  const [targetHelperLetter, setTargetHelperLetter] = useState<string>('A')

  // Build all simulation rows purely from courses + grades + local overrides
  const allSimulationRows = useMemo(
    () => buildSimulationRows(courses, grades, overrides, customCourses),
    [courses, grades, overrides, customCourses],
  )

  // Extract distinct semesters for selector
  const semesters = useMemo(() => {
    const set = new Set<string>()
    for (const row of allSimulationRows) {
      if (row.semester) set.add(row.semester)
    }
    return Array.from(set)
  }, [allSimulationRows])

  // Courses belonging to the selected semester (for the course dropdown)
  const semesterCourses = useMemo(() => {
    if (selectedSemester === 'all') return allSimulationRows
    return allSimulationRows.filter((r) => r.semester === selectedSemester)
  }, [allSimulationRows, selectedSemester])

  // Visible rows in the table after applying semester + course filter
  const visibleRows = useMemo(() => {
    let list = semesterCourses
    if (selectedCourseKey !== 'all') {
      list = list.filter((r) => r.key === selectedCourseKey)
    }
    return list
  }, [semesterCourses, selectedCourseKey])

  // Calculate GPA (for selected semester) and CPA (cumulative across all semesters)
  const impact = useMemo(
    () => calculateSimulationImpact(allSimulationRows, selectedSemester),
    [allSimulationRows, selectedSemester],
  )

  // Target helper active row & computation
  const activeHelperRow = useMemo(() => {
    if (targetHelperCourseKey) {
      const match = allSimulationRows.find((r) => r.key === targetHelperCourseKey)
      if (match) return match
    }
    if (selectedCourseKey !== 'all') {
      const match = allSimulationRows.find((r) => r.key === selectedCourseKey)
      if (match) return match
    }
    return visibleRows[0] || allSimulationRows[0] || null
  }, [targetHelperCourseKey, selectedCourseKey, visibleRows, allSimulationRows])

  const requiredFinalCalc = useMemo(() => {
    if (!activeHelperRow) return null
    return calculateRequiredFinalScore(
      activeHelperRow.simDiemQt,
      targetHelperLetter,
      activeHelperRow.simTrongSoQt,
    )
  }, [activeHelperRow, targetHelperLetter])

  // Handlers for updating ephemeral hypothetical values
  const handleUpdateRowOverride = useCallback(
    (row: SimulationRow, patch: Partial<GradeOverride>) => {
      if (row.isCustom) {
        setCustomCourses((prev) =>
          prev.map((item) => {
            if (item.id !== row.key) return item
            return {
              ...item,
              ...(patch.diemQt !== undefined ? { diemQt: patch.diemQt } : {}),
              ...(patch.diemCk !== undefined ? { diemCk: patch.diemCk } : {}),
              ...(patch.trongSoQt !== undefined ? { trongSoQt: patch.trongSoQt } : {}),
              ...(patch.credits !== undefined ? { credits: Math.max(1, Math.round(patch.credits)) } : {}),
              ...(patch.included !== undefined ? { included: patch.included } : {}),
            }
          }),
        )
        return
      }

      setOverrides((prev) => ({
        ...prev,
        [row.key]: {
          ...prev[row.key],
          ...patch,
        },
      }))
    },
    [],
  )

  const handleApplyTargetToRow = useCallback(
    (row: SimulationRow, targetLetter: string) => {
      if (!targetLetter) return
      const res = calculateRequiredFinalScore(row.simDiemQt, targetLetter, row.simTrongSoQt)
      if (!res.achievable || res.requiredCk === null) {
        toast.warning(
          `Với điểm QT ${row.simDiemQt.toFixed(1)}, không thể đạt mức ${targetLetter} (cần CK > 10.0). Hãy tăng điểm QT giả định trước!`,
        )
        return
      }
      handleUpdateRowOverride(row, { diemCk: res.requiredCk, included: true })
    },
    [handleUpdateRowOverride, toast],
  )

  const handleResetRow = useCallback((key: string) => {
    setOverrides((prev) => {
      const next = { ...prev }
      delete next[key]
      return next
    })
  }, [])

  const handleRemoveCustomCourse = useCallback((id: string) => {
    setCustomCourses((prev) => prev.filter((c) => c.id !== id))
    setSelectedCourseKey((prev) => (prev === id ? 'all' : prev))
  }, [])

  const handleResetAll = useCallback(() => {
    setOverrides({})
    setCustomCourses([])
    toast.info('Đã khôi phục toàn bộ bảng mô phỏng về điểm thực tế ban đầu.')
  }, [toast])

  const handleAddCustomCourse = useCallback(() => {
    const trimmedName = newCourseForm.name.trim()
    const trimmedCode = newCourseForm.code.trim().toUpperCase() || `HP${customCourses.length + 1}`
    if (!trimmedName) {
      toast.warning('Vui lòng nhập tên học phần giả định.')
      return
    }
    const targetSem =
      newCourseForm.semester.trim() ||
      (selectedSemester !== 'all' ? selectedSemester : semesters[0] || 'HK2 2025-2026')

    const customItem: CustomSimulatedCourse = {
      id: `sim-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: trimmedCode,
      name: trimmedName,
      semester: targetSem,
      credits: Math.max(1, Math.min(12, Math.round(Number(newCourseForm.credits) || 3))),
      trongSoQt: newCourseForm.trongSoQt,
      diemQt: clampScore(String(newCourseForm.diemQt)),
      diemCk: clampScore(String(newCourseForm.diemCk)),
      included: true,
    }

    setCustomCourses((prev) => [customItem, ...prev])
    setNewCourseForm({
      code: '',
      name: '',
      semester: targetSem,
      credits: 3,
      trongSoQt: 0.4,
      diemQt: 8.0,
      diemCk: 8.0,
    })
    setIsAddingCustom(false)
    toast.success(`Đã thêm môn giả định "${customItem.name}" vào kịch bản dự đoán.`)
  }, [newCourseForm, customCourses.length, selectedSemester, semesters, toast])

  const handleSemesterChange = (nextSemester: string) => {
    setSelectedSemester(nextSemester)
    setSelectedCourseKey('all')
  }

  const getLetterBadgeClass = (letter: string) => {
    if (letter.startsWith('A'))
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
    if (letter.startsWith('B'))
      return 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30'
    if (letter.startsWith('C'))
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30'
    if (letter.startsWith('D'))
      return 'bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/30'
    if (letter === 'F')
      return 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30'
    return 'bg-muted text-muted-foreground border-border'
  }

  const renderDeltaBadge = (delta: number, suffix = '') => {
    if (Math.abs(delta) < 0.005) {
      return (
        <span className="inline-flex items-center gap-0.5 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
          <Minus className="h-3 w-3" /> 0.00{suffix}
        </span>
      )
    }
    if (delta > 0) {
      return (
        <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
          <ArrowUpRight className="h-3 w-3" /> +{delta.toFixed(2)}
          {suffix}
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-400">
        <ArrowDownRight className="h-3 w-3" /> {delta.toFixed(2)}
        {suffix}
      </span>
    )
  }

  // TanStack Table Columns (Guardrail 4 compliance)
  const columns = useMemo<ColumnDef<SimulationRow>[]>(
    () => [
      {
        id: 'included',
        header: () => <div className="text-center w-8">Tính</div>,
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className="flex justify-center">
              <input
                type="checkbox"
                checked={item.included}
                onChange={(e) =>
                  handleUpdateRowOverride(item, { included: e.target.checked })
                }
                aria-label={`Tính môn ${item.name}`}
                className="h-4 w-4 rounded border-border accent-primary cursor-pointer"
              />
            </div>
          )
        },
      },
      {
        id: 'course',
        header: 'Học Phần & Kỳ Học',
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className="min-w-[190px] space-y-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-semibold text-foreground">{item.name}</span>
                {item.isCustom && (
                  <Badge className="bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30 text-[10px] py-0">
                    Môn giả định
                  </Badge>
                )}
                {!item.isCustom && item.isModified && (
                  <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 text-[10px] py-0">
                    Đang thử điểm
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Badge variant="outline" className="font-mono text-[10px] py-0">
                  {item.code}
                </Badge>
                <span>• {item.semester}</span>
              </div>
            </div>
          )
        },
      },
      {
        id: 'credits',
        header: () => <div className="text-center">TC</div>,
        cell: ({ row }) => {
          const item = row.original
          if (item.isCustom) {
            return (
              <Input
                type="number"
                min="1"
                max="12"
                value={item.credits}
                onChange={(e) =>
                  handleUpdateRowOverride(item, {
                    credits: Math.max(1, Math.min(12, Number(e.target.value) || 1)),
                  })
                }
                className="h-8 w-14 mx-auto text-center font-mono text-xs"
              />
            )
          }
          return <div className="text-center font-semibold">{item.credits}</div>
        },
      },
      {
        id: 'weight',
        header: () => <div className="text-center">Tỷ Lệ QT - CK</div>,
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className="flex justify-center">
              <select
                value={item.simTrongSoQt}
                disabled={!item.included}
                onChange={(e) =>
                  handleUpdateRowOverride(item, { trongSoQt: Number(e.target.value) })
                }
                aria-label={`Trọng số quá trình môn ${item.name}`}
                className="h-8 rounded-md border bg-background px-2 text-xs font-medium disabled:opacity-50"
              >
                {WEIGHT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )
        },
      },
      {
        id: 'diemQt',
        header: () => <div className="text-center">Điểm QT Giả Định</div>,
        cell: ({ row }) => {
          const item = row.original
          const changed = !item.isCustom && item.simDiemQt !== item.originalDiemQt
          return (
            <div className="flex flex-col items-center gap-0.5">
              <Input
                type="number"
                step="0.1"
                min="0"
                max="10"
                disabled={!item.included}
                value={item.simDiemQt}
                onChange={(e) =>
                  handleUpdateRowOverride(item, { diemQt: clampScore(e.target.value) })
                }
                aria-label={`Điểm quá trình giả định ${item.name}`}
                className={`h-8 w-20 text-center font-mono text-xs font-semibold ${
                  changed ? 'border-amber-500/60 bg-amber-500/5' : ''
                }`}
              />
              {changed && (
                <span className="text-[10px] text-muted-foreground">
                  Gốc: {item.originalDiemQt.toFixed(1)}
                </span>
              )}
            </div>
          )
        },
      },
      {
        id: 'diemCk',
        header: () => <div className="text-center">Điểm CK Giả Định</div>,
        cell: ({ row }) => {
          const item = row.original
          const changed = !item.isCustom && item.simDiemCk !== item.originalDiemCk
          const isFailingCk = item.included && (item.hasRealGrade || item.isModified) && item.simDiemCk < 3.0
          return (
            <div className="flex flex-col items-center gap-0.5">
              <Input
                type="number"
                step="0.1"
                min="0"
                max="10"
                disabled={!item.included}
                value={item.simDiemCk}
                onChange={(e) =>
                  handleUpdateRowOverride(item, { diemCk: clampScore(e.target.value) })
                }
                aria-label={`Điểm cuối kỳ giả định ${item.name}`}
                className={`h-8 w-20 text-center font-mono text-xs font-semibold ${
                  isFailingCk
                    ? 'border-rose-500/70 bg-rose-500/5 text-rose-600 dark:text-rose-400'
                    : changed
                    ? 'border-amber-500/60 bg-amber-500/5'
                    : ''
                }`}
              />
              {isFailingCk ? (
                <span className="text-[10px] font-medium text-rose-600 dark:text-rose-400">
                  Liệt CK (&lt;3.0)
                </span>
              ) : changed ? (
                <span className="text-[10px] text-muted-foreground">
                  Gốc: {item.originalDiemCk.toFixed(1)}
                </span>
              ) : null}
            </div>
          )
        },
      },
      {
        id: 'quickTarget',
        header: () => <div className="text-center">Mục Tiêu Nhanh</div>,
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className="flex justify-center">
              <select
                value=""
                disabled={!item.included}
                onChange={(e) => {
                  if (e.target.value) {
                    handleApplyTargetToRow(item, e.target.value)
                  }
                }}
                aria-label={`Chọn mục tiêu điểm chữ cho ${item.name}`}
                className="h-8 rounded-md border bg-background px-2 text-xs text-muted-foreground hover:text-foreground disabled:opacity-50"
              >
                <option value="">Đặt mức chữ...</option>
                {HUST_LETTER_TARGETS.map((t) => (
                  <option key={t.letter} value={t.letter}>
                    Đạt {t.letter} ({t.gpa4.toFixed(1)})
                  </option>
                ))}
              </select>
            </div>
          )
        },
      },
      {
        id: 'result',
        header: () => <div className="text-center">Kết Quả Dự Kiến</div>,
        cell: ({ row }) => {
          const item = row.original
          if (!item.included) {
            return (
              <div className="text-center text-xs italic text-muted-foreground">
                Tạm bỏ qua
              </div>
            )
          }

          const scoreDiff = !item.isCustom && item.hasRealGrade
            ? Math.round((item.simGpa4 - item.originalGpa4) * 100) / 100
            : 0

          return (
            <div className="flex flex-col items-center gap-1 min-w-[120px]">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-primary font-mono">
                  {item.simOverall10.toFixed(1)}
                </span>
                <Badge
                  variant="outline"
                  className={`font-bold text-[11px] px-1.5 py-0 ${getLetterBadgeClass(item.simLetter)}`}
                >
                  {item.simLetter}
                </Badge>
                <span className="text-xs font-semibold text-foreground font-mono">
                  ({item.simGpa4.toFixed(1)})
                </span>
              </div>
              {!item.isCustom && item.isModified && item.hasRealGrade && (
                <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                  <span>
                    Thực tế: {item.originalOverall10.toFixed(1)} ({item.originalLetter})
                  </span>
                  {scoreDiff !== 0 && (
                    <span
                      className={
                        scoreDiff > 0
                          ? 'font-bold text-emerald-600 dark:text-emerald-400'
                          : 'font-bold text-rose-600 dark:text-rose-400'
                      }
                    >
                      {scoreDiff > 0 ? `+${scoreDiff.toFixed(1)}` : scoreDiff.toFixed(1)}
                    </span>
                  )}
                </div>
              )}
            </div>
          )
        },
      },
      {
        id: 'actions',
        header: () => <div className="text-right">Khôi Phục</div>,
        cell: ({ row }) => {
          const item = row.original
          if (item.isCustom) {
            return (
              <div className="text-right">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => handleRemoveCustomCourse(item.key)}
                  title="Xóa môn giả định"
                  className="h-7 w-7 text-rose-600 hover:text-rose-700 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            )
          }

          return (
            <div className="text-right">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={!item.isModified}
                onClick={() => handleResetRow(item.key)}
                title="Khôi phục về điểm thật"
                className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Reset</span>
              </Button>
            </div>
          )
        },
      },
    ],
    [handleUpdateRowOverride, handleApplyTargetToRow, handleRemoveCustomCourse, handleResetRow],
  )

  const table = useReactTable({
    data: visibleRows,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  const isLoading = gradesLoading || coursesLoading
  const simStandingInfo = getAcademicStanding(impact.simulatedCpa4)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight">
              Công Cụ Dự Đoán Điểm & Mô Phỏng GPA/CPA
            </h2>
            <Badge className="bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30 text-xs">
              What-If Sandbox
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            Nhập thử điểm quá trình, điểm cuối kỳ theo từng môn hoặc học kỳ để xem trước biến động GPA & CPA
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onSwitchToRealGrades && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onSwitchToRealGrades}
              className="gap-1.5"
            >
              <Award className="h-4 w-4 text-primary" />
              <span>Xem Bảng Điểm Thực Tế</span>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsAddingCustom((prev) => !prev)}
            className="gap-1.5"
          >
            <Plus className="h-4 w-4 text-primary" />
            <span>Thêm môn giả định</span>
          </Button>
          <Button
            type="button"
            variant={impact.modifiedCount > 0 ? 'default' : 'secondary'}
            size="sm"
            disabled={impact.modifiedCount === 0}
            onClick={handleResetAll}
            className="gap-1.5"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset về điểm thật ({impact.modifiedCount})</span>
          </Button>
        </div>
      </div>

      {/* Non-Persistent Safety Notice Banner */}
      <div className="rounded-2xl border border-sky-500/25 bg-gradient-to-r from-sky-500/10 via-blue-500/5 to-transparent p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="space-y-0.5 text-xs">
            <p className="font-semibold text-foreground">
              Chế độ mô phỏng an toàn — Không ghi đè vào bảng điểm thật
            </p>
            <p className="text-muted-foreground">
              Mọi điểm số giả định, tỷ lệ trọng số hay môn học thêm thử tại đây chỉ tính toán tạm thời trên phiên làm việc. Nhấn{' '}
              <strong className="text-foreground">Reset về điểm thật</strong> bất kỳ lúc nào để khôi phục nguyên trạng.
            </p>
          </div>
        </div>
        {impact.modifiedCount > 0 && (
          <Badge variant="secondary" className="shrink-0 w-fit text-xs font-semibold">
            Đang giả định {impact.modifiedCount} học phần
          </Badge>
        )}
      </div>

      {/* Add Custom Hypothetical Course Drawer */}
      {isAddingCustom && (
        <div className="rounded-2xl border border-primary/30 bg-card p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <h3 className="font-bold text-sm">Thêm Học Phần Giả Định (Dự Kiến Kỳ Tới / Học Cải Thiện)</h3>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsAddingCustom(false)}
              className="h-7 text-xs"
            >
              Đóng
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Mã HP</label>
              <Input
                placeholder="VD: IT4060"
                value={newCourseForm.code}
                onChange={(e) => setNewCourseForm({ ...newCourseForm, code: e.target.value })}
                className="h-9 text-xs font-mono"
              />
            </div>
            <div className="space-y-1 lg:col-span-2">
              <label className="text-xs font-medium text-muted-foreground">Tên học phần *</label>
              <Input
                placeholder="VD: Trí tuệ nhân tạo"
                value={newCourseForm.name}
                onChange={(e) => setNewCourseForm({ ...newCourseForm, name: e.target.value })}
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Học kỳ</label>
              <Input
                placeholder={selectedSemester !== 'all' ? selectedSemester : semesters[0] || 'HK1 2026-2027'}
                value={newCourseForm.semester}
                onChange={(e) => setNewCourseForm({ ...newCourseForm, semester: e.target.value })}
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Số tín chỉ</label>
              <Input
                type="number"
                min="1"
                max="12"
                value={newCourseForm.credits}
                onChange={(e) =>
                  setNewCourseForm({ ...newCourseForm, credits: Number(e.target.value) || 3 })
                }
                className="h-9 text-xs text-center font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Tỷ lệ QT - CK</label>
              <select
                value={newCourseForm.trongSoQt}
                onChange={(e) =>
                  setNewCourseForm({ ...newCourseForm, trongSoQt: Number(e.target.value) })
                }
                className="h-9 w-full rounded-md border bg-background px-2 text-xs font-medium"
              >
                {WEIGHT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-1">
            <div className="flex items-center gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Điểm QT dự kiến</label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  max="10"
                  value={newCourseForm.diemQt}
                  onChange={(e) =>
                    setNewCourseForm({ ...newCourseForm, diemQt: clampScore(e.target.value) })
                  }
                  className="h-9 w-28 text-xs font-mono text-center font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Điểm CK dự kiến</label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  max="10"
                  value={newCourseForm.diemCk}
                  onChange={(e) =>
                    setNewCourseForm({ ...newCourseForm, diemCk: clampScore(e.target.value) })
                  }
                  className="h-9 w-28 text-xs font-mono text-center font-bold"
                />
              </div>
            </div>

            <Button type="button" size="sm" onClick={handleAddCustomCourse} className="gap-1.5">
              <Plus className="h-4 w-4" />
              <span>Đưa vào bảng tính thử</span>
            </Button>
          </div>
        </div>
      )}

      {/* 4 GPA & CPA Impact Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Semester GPA Impact */}
        <div className="rounded-2xl border bg-gradient-to-br from-primary/10 via-card to-card p-5 space-y-2 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider truncate">
              GPA Kỳ ({selectedSemester === 'all' ? 'Tất cả' : selectedSemester})
            </span>
            <Calculator className="h-4 w-4 text-primary shrink-0" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm font-semibold text-muted-foreground line-through decoration-muted-foreground/50">
                {impact.actualGpa4.toFixed(2)}
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-3xl font-extrabold text-foreground">
                {impact.simulatedGpa4.toFixed(2)}
              </span>
            </div>
            {renderDeltaBadge(impact.deltaGpa4)}
          </div>
          <p className="text-xs text-muted-foreground flex items-center justify-between">
            <span>
              Hệ 10: {impact.actualGpa10.toFixed(2)} →{' '}
              <strong className="text-foreground">{impact.simulatedGpa10.toFixed(2)}</strong>
            </span>
            <span>{impact.simulatedSemesterCredits} TC</span>
          </p>
        </div>

        {/* Card 2: Cumulative CPA Impact */}
        <div className="rounded-2xl border bg-gradient-to-br from-sky-500/10 via-card to-card p-5 space-y-2 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">
              CPA Tích Lũy Toàn Khóa
            </span>
            <TrendingUp className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm font-semibold text-muted-foreground line-through decoration-muted-foreground/50">
                {impact.actualCpa4.toFixed(2)}
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-3xl font-extrabold text-foreground">
                {impact.simulatedCpa4.toFixed(2)}
              </span>
            </div>
            {renderDeltaBadge(impact.deltaCpa4)}
          </div>
          <p className="text-xs text-muted-foreground flex items-center justify-between">
            <span>
              Hệ 10: {impact.actualCpa10.toFixed(2)} →{' '}
              <strong className="text-foreground">{impact.simulatedCpa10.toFixed(2)}</strong>
            </span>
            <span>/ 4.00</span>
          </p>
        </div>

        {/* Card 3: Standing & Scholarship Impact */}
        <div className="rounded-2xl border bg-gradient-to-br from-emerald-500/10 via-card to-card p-5 space-y-2 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Xếp Loại Học Lực Dự Kiến
            </span>
            <Award className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          </div>
          <div className="text-2xl font-extrabold">
            <span className={simStandingInfo.color}>{impact.simulatedStanding}</span>
          </div>
          <p className="text-xs text-muted-foreground">
            {impact.actualStanding !== impact.simulatedStanding ? (
              <span>
                Thay đổi từ <strong className="text-foreground">{impact.actualStanding}</strong> →{' '}
                <strong className={simStandingInfo.color}>{impact.simulatedStanding}</strong>
              </span>
            ) : (
              <span>Giữ vững mức xếp loại hiện tại ({impact.actualStanding})</span>
            )}
          </p>
        </div>

        {/* Card 4: Passed Credits & Fail Warning */}
        <div className="rounded-2xl border bg-card p-5 space-y-2 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Tín Chỉ Qua Môn
            </span>
            <GraduationCap className="h-4 w-4 text-primary shrink-0" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-3xl font-extrabold text-foreground">
              {impact.simulatedPassedCredits}{' '}
              <span className="text-xs font-normal text-muted-foreground">
                / {impact.simulatedTotalCredits} TC
              </span>
            </div>
            {impact.deltaPassedCredits !== 0 && (
              <Badge
                variant="outline"
                className={
                  impact.deltaPassedCredits > 0
                    ? 'text-emerald-600 border-emerald-500/30 text-[11px]'
                    : 'text-rose-600 border-rose-500/30 text-[11px]'
                }
              >
                {impact.deltaPassedCredits > 0
                  ? `+${impact.deltaPassedCredits} TC`
                  : `${impact.deltaPassedCredits} TC`}
              </Badge>
            )}
          </div>
          {impact.failedSimulatedCount > 0 ? (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>Cảnh báo: {impact.failedSimulatedCount} môn bị điểm F (học lại)</span>
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Thực tế đã tích lũy: {impact.actualPassedCredits} tín chỉ đạt
            </p>
          )}
        </div>
      </div>

      {/* Filter Bar (Semester + Course Selector) & Target Final Exam Helper */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Choose Semester & Course */}
        <div className="lg:col-span-6 rounded-2xl border bg-card p-4 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Filter className="h-3.5 w-3.5 text-primary" />
            <span>Chọn Học Kỳ & Môn Học Cần Thử Nghiệm</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="sim-semester-select" className="text-xs font-medium text-foreground">
                Học kỳ áp dụng GPA
              </label>
              <select
                id="sim-semester-select"
                value={selectedSemester}
                onChange={(e) => handleSemesterChange(e.target.value)}
                className="h-9 w-full rounded-lg border bg-background px-3 text-xs font-medium"
              >
                <option value="all">Tất cả học kỳ ({allSimulationRows.length} môn)</option>
                {semesters.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="sim-course-select" className="text-xs font-medium text-foreground">
                Chọn môn học cụ thể
              </label>
              <select
                id="sim-course-select"
                value={selectedCourseKey}
                onChange={(e) => {
                  setSelectedCourseKey(e.target.value)
                  if (e.target.value !== 'all') {
                    setTargetHelperCourseKey(e.target.value)
                  }
                }}
                className="h-9 w-full rounded-lg border bg-background px-3 text-xs font-medium"
              >
                <option value="all">
                  Tất cả môn trong kỳ ({semesterCourses.length} môn)
                </option>
                {semesterCourses.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Right: Reverse Target Final Exam Score Calculator */}
        <div className="lg:col-span-6 rounded-2xl border bg-card p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Target className="h-3.5 w-3.5 text-primary" />
              <span>Tính Điểm Thi Cuối Kỳ Cần Đạt</span>
            </div>
            {activeHelperRow && requiredFinalCalc?.achievable && requiredFinalCalc.requiredCk !== null && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  handleUpdateRowOverride(activeHelperRow, {
                    diemCk: requiredFinalCalc.requiredCk!,
                    included: true,
                  })
                }
                className="h-7 text-xs px-2.5"
              >
                Áp dụng CK = {requiredFinalCalc.requiredCk.toFixed(1)}
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
            <div className="sm:col-span-5">
              <select
                value={activeHelperRow?.key || ''}
                onChange={(e) => setTargetHelperCourseKey(e.target.value)}
                aria-label="Chọn môn tính điểm cuối kỳ mục tiêu"
                className="h-9 w-full rounded-lg border bg-background px-2.5 text-xs font-medium"
              >
                {allSimulationRows.map((r) => (
                  <option key={r.key} value={r.key}>
                    {r.code} (QT: {r.simDiemQt.toFixed(1)})
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <select
                value={targetHelperLetter}
                onChange={(e) => setTargetHelperLetter(e.target.value)}
                aria-label="Mức điểm chữ mong muốn"
                className="h-9 w-full rounded-lg border bg-background px-2.5 text-xs font-bold text-primary"
              >
                {HUST_LETTER_TARGETS.map((t) => (
                  <option key={t.letter} value={t.letter}>
                    Mục tiêu {t.letter}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-4 rounded-lg bg-muted/50 px-3 py-2 text-xs">
              {!activeHelperRow ? (
                <span className="text-muted-foreground">Chưa có môn học</span>
              ) : requiredFinalCalc?.achievable && requiredFinalCalc.requiredCk !== null ? (
                <div>
                  <span className="text-muted-foreground">Cần CK tối thiểu: </span>
                  <strong className="font-mono text-sm text-emerald-600 dark:text-emerald-400">
                    {requiredFinalCalc.requiredCk.toFixed(1)}
                  </strong>
                </div>
              ) : (
                <span className="font-medium text-rose-600 dark:text-rose-400">
                  Không khả thi (CK &gt; 10)
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Error & Loading States */}
      {gradesError && (
        <ErrorState
          title="Không thể tải dữ liệu điểm để mô phỏng"
          message={gradesError.message || 'Lỗi kết nối máy chủ khi tải bảng điểm.'}
          onRetry={() => refetch()}
        />
      )}

      {isLoading && (
        <LoadingState type="table" message="Đang chuẩn bị dữ liệu mô phỏng GPA/CPA..." />
      )}

      {/* Simulation Table via @tanstack/react-table */}
      {!isLoading && !gradesError && (
        <div className="rounded-2xl border bg-card shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground border-b">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th key={header.id} className="p-3.5 font-semibold">
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y text-xs sm:text-sm">
                {table.getRowModel().rows.map((row) => {
                  const item = row.original
                  return (
                    <tr
                      key={row.id}
                      className={`transition-colors hover:bg-muted/30 ${
                        !item.included
                          ? 'opacity-50 bg-muted/20'
                          : item.isCustom
                          ? 'bg-purple-500/5'
                          : item.isModified
                          ? 'bg-amber-500/5'
                          : ''
                      }`}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="p-3.5">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  )
                })}

                {table.getRowModel().rows.length === 0 && (
                  <tr>
                    <td colSpan={columns.length} className="p-0">
                      <EmptyState
                        title="Không có học phần nào phù hợp bộ lọc"
                        description="Hãy chọn học kỳ khác hoặc nhấn 'Thêm môn giả định' để bắt đầu tính thử GPA/CPA."
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
