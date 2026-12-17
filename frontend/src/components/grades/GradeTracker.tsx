import { useState, useMemo, useCallback } from 'react'
import {
  useLegacyTable as useReactTable,
  getCoreRowModel,
  type LegacyColumnDef as ColumnDef,
} from '@tanstack/react-table/legacy'
import { flexRender } from '@tanstack/react-table'
import {
  Award,
  Edit2,
  Check,
  X,
  Trash2,
  GraduationCap,
  TrendingUp,
  RefreshCw,
  Info,
  Calculator,
  Calendar,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { LoadingState, ErrorState, EmptyState, useToast, useConfirm } from '@/components/shared'
import { useGrades, useGpa, useCpa, useUpdateGradeRecord, useDeleteGradeRecord } from '@/hooks/useGrades'
import { useCourses } from '@/hooks/useCourses'
import { GradeSimulator } from './GradeSimulator'
import {
  getAcademicStanding,
  isValidScore,
  toGradeRecord,
  DEFAULT_PROCESS_WEIGHT,
  FAIL_COMPONENT_BELOW,
  SCORE_STEP,
} from '@/lib/score.utils'
import type { GradeRecord } from '@/types/student'

interface GradeTrackerProps {
  onOpenSimulator?: () => void
}

export function GradeTracker({ onOpenSimulator }: GradeTrackerProps = {}) {
  const [mode, setMode] = useState<'real' | 'simulate'>('real')
  const [selectedSemester, setSelectedSemester] = useState<string>('')
  const { data: grades, isLoading, isFetching, error, refetch } = useGrades()
  const { data: courses } = useCourses()
  const { data: gpaData } = useGpa(selectedSemester || undefined)
  const { data: cpaData } = useCpa()
  const updateGradeMutation = useUpdateGradeRecord()
  const deleteGradeMutation = useDeleteGradeRecord()
  const { toast } = useToast()
  const confirm = useConfirm()

  const [editingGradeId, setEditingGradeId] = useState<string | null>(null)
  // Giữ dạng chuỗi để ô trống nghĩa là "chưa có điểm", không phải 0
  const [editScores, setEditScores] = useState({ qt: '', ck: '' })

  const courseMap = useMemo(() => new Map(courses?.map((c) => [c.id, c])), [courses])
  const persistedClassIds = useMemo(
    () => new Set((grades ?? []).filter((g) => g.diemQt !== null || g.diemCk !== null).map((g) => g.classId)),
    [grades],
  )

  const handleStartEdit = useCallback((grade: GradeRecord) => {
    setEditingGradeId(grade.id)
    setEditScores({ qt: grade.diemQt?.toString() ?? '', ck: grade.diemCk?.toString() ?? '' })
  }, [])

  const handleCancelEdit = useCallback(() => {
    setEditingGradeId(null)
  }, [])

  const handleSaveEdit = useCallback(
    (classId: string) => {
      const parse = (text: string) => (text.trim() === '' ? null : Number(text))
      const scores = { diemQt: parse(editScores.qt), diemCk: parse(editScores.ck) }
      if (![scores.diemQt, scores.diemCk].every((v) => v === null || isValidScore(v))) {
        toast.warning(`Điểm phải từ 0 đến 10, bước ${SCORE_STEP}.`)
        return
      }
      updateGradeMutation.mutate(
        { classId, scores },
        {
          onSuccess: () => {
            setEditingGradeId(null)
            toast.success('Đã lưu điểm học phần.')
          },
          onError: (err) => toast.error(err.message || 'Cập nhật điểm thất bại.'),
        },
      )
    },
    [editScores, updateGradeMutation, toast],
  )

  const handleDelete = useCallback(
    async (grade: GradeRecord, name: string) => {
      const ok = await confirm({
        title: 'Xóa điểm',
        description: `Xóa điểm quá trình và cuối kỳ của "${name}"? Thao tác này không hoàn tác được.`,
        confirmText: 'Xóa điểm',
        variant: 'danger',
      })
      if (!ok) return
      deleteGradeMutation.mutate(grade.classId, {
        onError: (err) => toast.error(err.message || 'Xóa điểm thất bại.'),
      })
    },
    [confirm, deleteGradeMutation, toast],
  )

  // Ghép các lớp đang học nhưng chưa nhập điểm để SV có thể nhập điểm ngay trên bảng điểm
  const tableData = useMemo<GradeRecord[]>(() => {
    const existing = grades ?? []
    const seen = new Set(existing.map((g) => g.classId))
    const ungraded = (courses ?? [])
      .filter((c) => !seen.has(c.id))
      .map((c) =>
        toGradeRecord({
          id: c.id,
          classId: c.id,
          courseName: c.name,
          courseCode: c.code,
          credits: c.credits,
          semester: c.semester,
          diemQt: null,
          diemCk: null,
          trongSoQt: c.trongSoQt ?? DEFAULT_PROCESS_WEIGHT,
        }),
      )
    return [...existing, ...ungraded]
  }, [grades, courses])

  // TanStack Table columns definition
  const columns = useMemo<ColumnDef<GradeRecord>[]>(
    () => [
      {
        id: 'course',
        header: 'Môn Học',
        cell: ({ row }) => {
          const grade = row.original
          const course = courseMap.get(grade.classId)
          const semester = course?.semester || grade.semester
          return (
            <div>
              <div className="font-semibold text-foreground">
                {course?.name || grade.courseName || 'Môn học không xác định'}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                <Badge variant="outline" className="font-mono text-[10px] py-0">
                  {course?.code || grade.courseCode || 'HP'}
                </Badge>
                {semester && <span className="font-mono text-[11px]">Kỳ {semester}</span>}
                <span>• {course?.instructor || 'Bộ môn'}</span>
                {grade.updatedAt && (
                  <span className="text-[10px] opacity-75">
                    • Lưu {new Date(grade.updatedAt).toLocaleDateString('vi-VN')}
                  </span>
                )}
              </div>
            </div>
          )
        },
      },
      {
        id: 'credits',
        header: () => <div className="text-center">Tín Chỉ</div>,
        cell: ({ row }) => {
          const course = courseMap.get(row.original.classId)
          return <div className="text-center font-medium">{course?.credits ?? row.original.credits ?? 0}</div>
        },
      },
      ...(['qt', 'ck'] as const).map(
        (part): ColumnDef<GradeRecord> => ({
          id: part,
          header: () => <div className="text-center">{part === 'qt' ? 'Quá Trình' : 'Cuối Kỳ'}</div>,
          cell: ({ row }) => {
            const grade = row.original
            const weight = part === 'qt' ? grade.trongSoQt : 1 - grade.trongSoQt
            if (editingGradeId === grade.id) {
              return (
                <Input
                  type="number"
                  step={SCORE_STEP}
                  min="0"
                  max="10"
                  aria-label={part === 'qt' ? 'Điểm quá trình' : 'Điểm cuối kỳ'}
                  className="h-8 w-16 text-center mx-auto text-xs"
                  value={editScores[part]}
                  onChange={(e) => setEditScores((prev) => ({ ...prev, [part]: e.target.value }))}
                />
              )
            }
            const score = part === 'qt' ? grade.diemQt : grade.diemCk
            return (
              <div className="text-center font-mono">
                {score?.toFixed(1) ?? '-'}
                <div className="text-[10px] text-muted-foreground">{Math.round(weight * 100)}%</div>
              </div>
            )
          },
        }),
      ),
      {
        id: 'overall',
        header: () => <div className="text-center">Điểm Hệ 10</div>,
        cell: ({ row }) => (
          <div className="text-center font-bold text-primary">
            {row.original.overallScore?.toFixed(1) ?? '-'}
          </div>
        ),
      },
      {
        id: 'letterGrade',
        header: () => <div className="text-center">Điểm Chữ</div>,
        cell: ({ row }) => {
          const letter = row.original.letterGrade
          return (
            <div className="text-center">
              <Badge
                variant={
                  letter.startsWith('A')
                    ? 'default'
                    : letter.startsWith('B')
                    ? 'secondary'
                    : 'outline'
                }
                className={`font-bold text-xs ${letter === 'F' ? 'border-rose-500/40 text-rose-600 dark:text-rose-400' : ''}`}
              >
                {letter}
              </Badge>
            </div>
          )
        },
      },
      {
        id: 'gpa',
        header: () => <div className="text-center">Điểm Hệ 4</div>,
        cell: ({ row }) => (
          <div className="text-center font-bold text-foreground">
            {row.original.gpaScore?.toFixed(1) ?? '-'}
          </div>
        ),
      },
      {
        id: 'actions',
        header: () => <div className="text-right">Thao Tác</div>,
        cell: ({ row }) => {
          const grade = row.original
          const isEditing = editingGradeId === grade.id
          const isSaving =
            updateGradeMutation.isPending && updateGradeMutation.variables?.classId === grade.classId
          const canDelete = persistedClassIds.has(grade.classId) || (grades ?? []).some((g) => g.classId === grade.classId)

          if (isEditing) {
            return (
              <div className="flex items-center justify-end gap-1">
                <Button
                  size="icon"
                  variant="default"
                  className="h-7 w-7"
                  disabled={isSaving}
                  onClick={() => handleSaveEdit(grade.classId)}
                  title="Lưu điểm"
                >
                  <Check className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="icon"
                  variant="outline"
                  className="h-7 w-7"
                  onClick={handleCancelEdit}
                  title="Hủy"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            )
          }

          return (
            <div className="flex items-center justify-end gap-1 whitespace-nowrap">
              <Button
                size="sm"
                variant="ghost"
                className="h-8 gap-1 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => handleStartEdit(grade)}
              >
                <Edit2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Nhập điểm</span>
              </Button>
              {canDelete && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  disabled={deleteGradeMutation.isPending}
                  onClick={() =>
                    handleDelete(grade, courseMap.get(grade.classId)?.name || grade.courseName || grade.classId)
                  }
                  title="Xóa điểm"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          )
        },
      },
    ],
    [
      courseMap,
      editingGradeId,
      editScores,
      updateGradeMutation.isPending,
      updateGradeMutation.variables,
      handleSaveEdit,
      handleCancelEdit,
      handleStartEdit,
      handleDelete,
      deleteGradeMutation.isPending,
      persistedClassIds,
      grades,
    ],
  )

  const table = useReactTable({
    data: tableData,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  const cpaValue = cpaData?.cpa ?? 0
  const standing =
    cpaData?.standing != null
      ? getAcademicStanding(cpaValue)
      : { text: 'Chưa có dữ liệu', color: 'text-muted-foreground' }

  const activeGpaSemester = selectedSemester || gpaData?.semester || ''

  if (mode === 'simulate') {
    return <GradeSimulator onSwitchToRealGrades={() => setMode('real')} />
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Bảng Điểm & Theo Dõi GPA / CPA</h2>
          <p className="text-sm text-muted-foreground">
            Quản lý điểm quá trình, cuối kỳ theo trọng số từng lớp và tự động tính GPA học kỳ, CPA tích lũy
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={() => {
              if (onOpenSimulator) {
                onOpenSimulator()
              } else {
                setMode('simulate')
              }
            }}
            className="gap-1.5 bg-gradient-to-r from-sky-600 via-blue-600 to-cyan-700 hover:from-sky-700 hover:to-blue-700 text-white cursor-pointer"
          >
            <Calculator className="h-4 w-4" />
            <span>Dự đoán điểm</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="gap-1.5 w-fit"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin text-primary' : ''}`} />
            <span>Làm mới bảng điểm</span>
          </Button>
        </div>
      </div>

      {/* GPA & CPA Summary Highlights */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border bg-gradient-to-br from-primary/10 via-card to-card p-5 space-y-1 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">CPA Tích Lũy (Hệ 4)</span>
            <Award className="h-4 w-4 text-primary" />
          </div>
          <div className="text-3xl font-extrabold text-foreground">
            {cpaValue.toFixed(2)}{' '}
            <span className="text-sm font-normal text-muted-foreground">/ 4.0</span>
          </div>
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            Xếp loại:{' '}
            <span className={`font-semibold ${standing.color}`}>{standing.text}</span>
            <span className="opacity-80">• TB hệ 10: {(cpaData?.gpa10 ?? 0).toFixed(2)}</span>
          </p>
        </div>

        <div className="rounded-2xl border bg-gradient-to-br from-blue-500/10 via-card to-card p-5 space-y-1 shadow-xs">
          <div className="flex items-center justify-between gap-2 text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-blue-500" /> GPA Học Kỳ
            </span>
            {(gpaData?.semesters?.length ?? 0) > 0 && (
              <select
                aria-label="Chọn học kỳ xem GPA"
                value={activeGpaSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="rounded-md border bg-background px-1.5 py-0.5 font-mono text-[11px] text-foreground"
              >
                {gpaData!.semesters.map((s) => (
                  <option key={s.semester} value={s.semester}>
                    Kỳ {s.semester}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="text-3xl font-extrabold text-foreground">
            {(gpaData?.gpa4 ?? 0).toFixed(2)}{' '}
            <span className="text-sm font-normal text-muted-foreground">/ 4.0</span>
          </div>
          <p className="text-xs text-muted-foreground">
            {gpaData?.semester
              ? `Kỳ ${gpaData.semester} • ${gpaData.totalCredits} TC (${gpaData.standing ?? 'Chưa xếp loại'})`
              : 'Chưa có học kỳ đủ điểm'}
          </p>
        </div>

        <div className="rounded-2xl border bg-gradient-to-br from-sky-500/10 via-card to-card p-5 space-y-1 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Tín Chỉ Tích Lũy</span>
            <GraduationCap className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="text-3xl font-extrabold text-foreground">
            {cpaData?.totalAccumulatedCredits ?? 0}{' '}
            <span className="text-sm font-normal text-muted-foreground">
              / {cpaData?.totalCredits ?? 0} TC
            </span>
          </div>
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
            <span>
              {(cpaData?.failedCredits ?? 0) > 0
                ? `${cpaData!.failedCredits} tín chỉ chưa đạt (F)`
                : 'Không có tín chỉ nợ'}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border bg-card p-5 space-y-2 shadow-xs text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5 font-semibold text-foreground">
            <Info className="h-4 w-4 text-primary" />
            <span>Quy chế tính điểm (QĐ 4600)</span>
          </div>
          <p>
            Điểm HP = QT × trọng số + CK × (1 − trọng số), làm tròn 1 chữ số theo từng lớp.
          </p>
          <p>
            Đầu điểm dưới {FAIL_COMPONENT_BELOW} bị điểm liệt <strong>F</strong>; thiếu điểm là <strong>X</strong>; học lại lấy lần cao nhất.
          </p>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <ErrorState
          title="Không thể tải bảng điểm"
          message={error.message || 'Lỗi kết nối máy chủ khi lấy dữ liệu điểm số.'}
          onRetry={() => refetch()}
          isRetrying={isFetching}
        />
      )}

      {/* Loading state */}
      {isLoading && (
        <LoadingState type="table" message="Đang tải dữ liệu điểm học phần từ hệ thống..." />
      )}

      {/* TanStack Table View */}
      {!isLoading && !error && (
        <div className="rounded-2xl border bg-card shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground border-b">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th key={header.id} className="p-4 font-semibold">
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y text-xs sm:text-sm">
                {table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className={`hover:bg-muted/30 transition-colors ${
                      editingGradeId === row.original.id ? 'bg-primary/5' : ''
                    }`}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="p-4">
                        {/* Gọi cell như hàm thường: flexRender coi mỗi lần tạo lại `columns` là component mới
                            và gắn lại ô nhập, làm mất focus khi đang gõ */}
                        {typeof cell.column.columnDef.cell === 'function'
                          ? cell.column.columnDef.cell(cell.getContext())
                          : cell.column.columnDef.cell}
                      </td>
                    ))}
                  </tr>
                ))}

                {table.getRowModel().rows.length === 0 && (
                  <tr>
                    <td colSpan={columns.length} className="p-0">
                      <EmptyState
                        title="Chưa có dữ liệu điểm học phần"
                        description="Học kỳ này chưa có điểm số nào được ghi nhận. Vui lòng thêm hoặc đăng ký học phần trước."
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
