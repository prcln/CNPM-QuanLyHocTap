import { useState } from 'react'
import {
  CheckCircle2,
  Circle,
  Clock,
  Plus,
  Search,
  Trash2,
  Edit2,
  Calendar,
  AlertTriangle,
  RefreshCw,
  Sparkles,
  Users,
  Globe2,
  PlayCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { LoadingState, ErrorState, EmptyState, useToast, useConfirm } from '@/components/shared'
import {
  useAssignments,
  useCreateAssignment,
  useUpdateAssignment,
  useUpdateAssignmentStatus,
  useToggleAssignmentStatus,
  useDeleteAssignment,
} from '@/hooks/useAssignments'
import { useCourses } from '@/hooks/useCourses'
import { useReminderSettings } from '@/hooks/useNotifications'
import { useDebounce } from '@/hooks/useDebounce'
import {
  DEFAULT_TIMEZONE,
  formatDeadlineInTimezone,
  getDeadlineBadgeInfo,
} from '@/lib/deadline.utils'
import { AssignmentModal } from './AssignmentModal'
import { AssignmentGroupModal } from './AssignmentGroupModal'
import type { Assignment, AssignmentPriority, AssignmentStatus } from '@/types/student'

export function AssignmentList() {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCourseId, setSelectedCourseId] = useState<string | 'all'>('all')
  const [statusFilter, setStatusFilter] = useState<AssignmentStatus | 'all'>('all')
  const [priorityFilter, setPriorityFilter] = useState<AssignmentPriority | 'all'>('all')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null)
  const [groupModalAssignment, setGroupModalAssignment] = useState<Assignment | null>(null)

  const debouncedSearch = useDebounce(searchTerm, 300)

  const { data: assignments, isLoading, isFetching, error, refetch } = useAssignments({
    classId: selectedCourseId,
    status: statusFilter,
    priority: priorityFilter,
    search: debouncedSearch,
  })

  const { data: courses } = useCourses()
  const { data: reminderSettings } = useReminderSettings()
  const timezone = reminderSettings?.timezone ?? DEFAULT_TIMEZONE

  const createMutation = useCreateAssignment()
  const updateMutation = useUpdateAssignment()
  const updateStatusMutation = useUpdateAssignmentStatus()
  const toggleMutation = useToggleAssignmentStatus()
  const deleteMutation = useDeleteAssignment()
  const { toast } = useToast()
  const confirm = useConfirm()

  const handleOpenAdd = () => {
    setEditingAssignment(null)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (item: Assignment) => {
    setEditingAssignment(item)
    setIsModalOpen(true)
  }

  const handleDelete = async (id: string, title: string) => {
    const ok = await confirm({
      title: 'Xóa Bài Tập',
      description: `Bạn có chắc muốn xóa bài tập "${title}"? Thao tác này sẽ xóa nhiệm vụ khỏi lớp học phần.`,
      confirmText: 'Xóa bài tập',
      variant: 'danger',
    })
    if (ok) {
      deleteMutation.mutate(id, {
        onSuccess: () => toast.success(`Đã xóa bài tập "${title}" thành công.`),
        onError: (err) => toast.error(err.message || 'Không thể xóa bài tập. Vui lòng thử lại.'),
      })
    }
  }

  const handleToggle = (id: string) => {
    toggleMutation.mutate(id, {
      onSuccess: () => toast.info('Đã cập nhật trạng thái bài tập.'),
      onError: (err) => toast.error(err.message || 'Cập nhật trạng thái thất bại.'),
    })
  }

  const handleChangeStatus = (id: string, status: AssignmentStatus) => {
    updateStatusMutation.mutate(
      { id, status },
      {
        onSuccess: () => toast.info('Đã lưu tiến độ cá nhân.'),
        onError: (err) => toast.error(err.message || 'Cập nhật tiến độ thất bại.'),
      },
    )
  }

  const handleFormSubmit = (data: Omit<Assignment, 'id' | 'createdAt'>) => {
    if (editingAssignment) {
      updateMutation.mutate(
        { id: editingAssignment.id, updates: data },
        {
          onSuccess: () => {
            setIsModalOpen(false)
            toast.success(`Cập nhật bài tập "${data.title}" thành công.`)
          },
          onError: (err) => toast.error(err.message || 'Cập nhật bài tập thất bại.'),
        },
      )
    } else {
      createMutation.mutate(data, {
        onSuccess: () => {
          setIsModalOpen(false)
          toast.success(`Thêm mới bài tập "${data.title}" thành công.`)
        },
        onError: (err) => toast.error(err.message || 'Thêm mới bài tập thất bại.'),
      })
    }
  }

  const courseMap = new Map(courses?.map((c) => [c.id, c]))

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Bài Tập & Nhiệm Vụ Deadline</h2>
          <p className="text-sm text-muted-foreground flex flex-wrap items-center gap-2">
            <span>Theo dõi tiến độ cá nhân, làm bài tập nhóm theo lớp và nhận nhắc hạn tự động</span>
            <Badge variant="outline" className="font-mono text-[11px] gap-1 py-0">
              <Globe2 className="h-3 w-3 text-primary" />
              {timezone}
            </Badge>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="gap-1.5"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin text-primary' : ''}`} />
            <span className="hidden sm:inline">Làm mới</span>
          </Button>
          <Button onClick={handleOpenAdd} className="gap-2 shadow-xs">
            <Plus className="h-4 w-4" /> Thêm Nhiệm Vụ
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Tìm theo tên bài tập, mô tả..."
            className="pl-9 h-9"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Filter by class */}
        <div>
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="w-full h-9 rounded-md border bg-background px-3 text-xs shadow-xs focus:ring-1 focus:ring-ring"
          >
            <option value="all">Tất cả lớp học phần</option>
            {courses?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} - {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Filter by status */}
        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as AssignmentStatus | 'all')}
            className="w-full h-9 rounded-md border bg-background px-3 text-xs shadow-xs focus:ring-1 focus:ring-ring"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="pending">Chưa làm (Pending)</option>
            <option value="in_progress">Đang làm (In Progress)</option>
            <option value="completed">Đã xong (Completed)</option>
          </select>
        </div>

        {/* Filter by priority */}
        <div>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as AssignmentPriority | 'all')}
            className="w-full h-9 rounded-md border bg-background px-3 text-xs shadow-xs focus:ring-1 focus:ring-ring"
          >
            <option value="all">Tất cả độ ưu tiên</option>
            <option value="high">🔴 Cao (High)</option>
            <option value="medium">🟡 Trung bình (Medium)</option>
            <option value="low">🟢 Thấp (Low)</option>
          </select>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <ErrorState
          title="Không thể tải danh sách bài tập"
          message={error.message || 'Lỗi kết nối máy chủ khi lấy dữ liệu bài tập và nhiệm vụ.'}
          onRetry={() => refetch()}
          isRetrying={isFetching}
        />
      )}

      {/* Loading Skeleton */}
      {isLoading ? (
        <LoadingState type="skeleton" count={4} />
      ) : !error ? (
        <div className="space-y-3">
          {assignments?.map((item) => {
            const course = courseMap.get(item.classId)
            const isCompleted = item.status === 'completed'
            const isInProgress = item.status === 'in_progress'
            const dueInfo = getDeadlineBadgeInfo(item.dueDate, item.status)
            const isToggling = toggleMutation.isPending && toggleMutation.variables === item.id
            const isDeleting = deleteMutation.isPending && deleteMutation.variables === item.id
            const canEditDefinition = item.canEdit !== false
            const courseCode = course?.code || item.courseCode

            return (
              <div
                key={item.id}
                className={`group flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl border bg-card p-4 transition-all duration-200 hover:shadow-xs ${
                  isCompleted ? 'bg-muted/20 opacity-80' : ''
                } ${isDeleting ? 'opacity-40 pointer-events-none' : ''}`}
                style={{
                  borderLeft: `4px solid ${course?.colorTag || '#3b82f6'}`,
                }}
              >
                {/* Left: Checkbox + Content */}
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => handleToggle(item.id)}
                    disabled={isToggling}
                    className="mt-0.5 rounded-full p-0.5 text-muted-foreground hover:text-primary transition-colors shrink-0 cursor-pointer"
                    title={isCompleted ? 'Đánh dấu chưa hoàn thành' : 'Đánh dấu hoàn thành'}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    ) : isInProgress ? (
                      <PlayCircle className="h-5 w-5 text-sky-500" />
                    ) : (
                      <Circle className="h-5 w-5 text-muted-foreground hover:border-primary" />
                    )}
                  </button>

                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm font-semibold transition-all ${
                          isCompleted ? 'line-through text-muted-foreground' : 'text-foreground'
                        }`}
                      >
                        {item.title}
                      </span>

                      {courseCode && (
                        <Badge variant="outline" className="text-xs font-mono py-0 px-2">
                          {courseCode}
                          {(course?.classCode || item.classCode) ? ` • ${course?.classCode || item.classCode}` : ''}
                        </Badge>
                      )}

                      <Badge
                        variant="outline"
                        className={`text-xs py-0 px-2 ${
                          item.priority === 'high'
                            ? 'border-red-500/40 text-red-600 dark:text-red-400 bg-red-500/10'
                            : item.priority === 'medium'
                            ? 'border-amber-500/40 text-amber-600 dark:text-amber-400 bg-amber-500/10'
                            : 'text-muted-foreground'
                        }`}
                      >
                        {item.priority === 'high'
                          ? 'Ưu tiên cao'
                          : item.priority === 'medium'
                          ? 'Trung bình'
                          : 'Thấp'}
                      </Badge>
                    </div>

                    {item.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Right: Personal Status + Timezone Deadline + Actions */}
                <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0">
                  {/* Personal progress selector (pending / in_progress / completed) */}
                  <select
                    aria-label={`Trạng thái của ${item.title}`}
                    value={item.status}
                    onChange={(e) => handleChangeStatus(item.id, e.target.value as AssignmentStatus)}
                    className="h-8 rounded-lg border bg-background px-2 text-xs font-medium shadow-2xs cursor-pointer"
                  >
                    <option value="pending">Chưa làm</option>
                    <option value="in_progress">Đang làm</option>
                    <option value="completed">Đã xong</option>
                  </select>

                  <div className="flex items-center gap-2">
                    <div
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium ${dueInfo.colorClass}`}
                    >
                      {dueInfo.isOverdue ? (
                        <AlertTriangle className="h-3 w-3" />
                      ) : (
                        <Calendar className="h-3 w-3" />
                      )}
                      <span>
                        {item.dueDate ? `${formatDeadlineInTimezone(item.dueDate, timezone)} (${dueInfo.label})` : dueInfo.label}
                      </span>
                    </div>

                    {item.estimatedHours && (
                      <span className="text-xs text-muted-foreground hidden md:inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {item.estimatedHours}h
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 opacity-90 group-hover:opacity-100">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10"
                      onClick={() => setGroupModalAssignment(item)}
                      title="Nhóm làm bài tập"
                    >
                      <Users className="h-3.5 w-3.5" />
                    </Button>
                    {canEditDefinition && (
                      <>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-foreground"
                          onClick={() => handleOpenEdit(item)}
                          title="Chỉnh sửa nhiệm vụ"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => handleDelete(item.id, item.title)}
                          title="Xóa bài tập"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )
          })}

          {assignments?.length === 0 && (
            <EmptyState
              title="Không có bài tập nào cần làm"
              description="Tuyệt vời! Bạn đã hoàn thành hết các nhiệm vụ hoặc chưa có bài tập nào theo bộ lọc này."
              actionLabel="Thêm Bài Tập Mới"
              onAction={handleOpenAdd}
              icon={Sparkles}
            />
          )}
        </div>
      ) : null}

      {/* Assignment Modal */}
      <AssignmentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleFormSubmit}
        initialData={editingAssignment}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />

      {/* Assignment Group Modal */}
      <AssignmentGroupModal
        isOpen={!!groupModalAssignment}
        onClose={() => setGroupModalAssignment(null)}
        assignment={groupModalAssignment}
      />
    </div>
  )
}
