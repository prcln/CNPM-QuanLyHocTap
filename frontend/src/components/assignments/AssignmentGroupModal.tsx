import { useState } from 'react'
import {
  Users,
  UserPlus,
  LogOut,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Search,
  Sparkles,
  UserCheck,
  FolderGit2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { LoadingState, ErrorState, EmptyState, useToast, useConfirm } from '@/components/shared'
import { useAuth } from '@/context/AuthContext'
import {
  useAssignmentGroups,
  useCreateAssignmentGroup,
  useUpdateAssignmentGroup,
  useDeleteAssignmentGroup,
  useJoinAssignmentGroup,
  useLeaveAssignmentGroup,
} from '@/hooks/useAssignments'
import type { Assignment, AssignmentGroup } from '@/types/student'

interface AssignmentGroupModalProps {
  isOpen: boolean
  onClose: () => void
  assignment: Assignment | null
}

export function AssignmentGroupModal({
  isOpen,
  onClose,
  assignment,
}: AssignmentGroupModalProps) {
  const { user } = useAuth()
  const { toast } = useToast()
  const confirm = useConfirm()

  const [isCreating, setIsCreating] = useState(false)
  const [newTopic, setNewTopic] = useState('')
  const [editingGroupId, setEditingGroupId] = useState<number | null>(null)
  const [editingTopic, setEditingTopic] = useState('')
  const [searchTerm, setSearchTerm] = useState('')

  const currentMasv = user?.studentId ? Number(user.studentId) : 20210001
  const currentFullName = user?.fullName || user?.username || 'Sinh viên'
  const isLecturerOrAdmin = user?.role === 'GV' || user?.role === 'AD'

  const {
    data: groups = [],
    isLoading,
    isFetching,
    error,
    refetch,
  } = useAssignmentGroups(assignment?.id)

  const createGroupMutation = useCreateAssignmentGroup(assignment?.id)
  const updateGroupMutation = useUpdateAssignmentGroup(assignment?.id)
  const deleteGroupMutation = useDeleteAssignmentGroup(assignment?.id)
  const joinGroupMutation = useJoinAssignmentGroup(assignment?.id)
  const leaveGroupMutation = useLeaveAssignmentGroup(assignment?.id)

  if (!isOpen || !assignment) return null

  // Find if current student is already in a group
  const myGroup = groups.find((g) =>
    g.members?.some((m) => Number(m.masv) === currentMasv),
  )

  const handleStartCreate = () => {
    setNewTopic('')
    setIsCreating(true)
  }

  const handleCancelCreate = () => {
    setIsCreating(false)
    setNewTopic('')
  }

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTopic.trim()) {
      toast.warning('Vui lòng nhập tên đề tài của nhóm.')
      return
    }

    createGroupMutation.mutate(
      {
        deTai: newTopic.trim(),
        masv: currentMasv,
      },
      {
        onSuccess: () => {
          toast.success('Đã tạo nhóm bài tập thành công!')
          setIsCreating(false)
          setNewTopic('')
        },
        onError: (err: any) => {
          toast.error(err?.message || 'Tạo nhóm thất bại. Vui lòng thử lại.')
        },
      },
    )
  }

  const handleStartEdit = (group: AssignmentGroup) => {
    setEditingGroupId(group.manhom)
    setEditingTopic(group.deTai)
  }

  const handleCancelEdit = () => {
    setEditingGroupId(null)
    setEditingTopic('')
  }

  const handleSaveEdit = (manhom: number) => {
    if (!editingTopic.trim()) {
      toast.warning('Tên đề tài không được để trống.')
      return
    }

    updateGroupMutation.mutate(
      { manhom, deTai: editingTopic.trim() },
      {
        onSuccess: () => {
          toast.success('Cập nhật đề tài nhóm thành công!')
          setEditingGroupId(null)
          setEditingTopic('')
        },
        onError: (err: any) => {
          toast.error(err?.message || 'Cập nhật đề tài thất bại.')
        },
      },
    )
  }

  const handleJoin = async (group: AssignmentGroup) => {
    if (myGroup) {
      toast.warning('Bạn đã ở trong một nhóm rồi. Vui lòng rời nhóm hiện tại trước khi chuyển sang nhóm khác.')
      return
    }

    const ok = await confirm({
      title: 'Tham gia nhóm làm bài',
      description: `Bạn có muốn tham gia Nhóm #${group.manhom} ("${group.deTai}") không?`,
      confirmText: 'Tham gia nhóm',
      variant: 'info',
    })

    if (ok) {
      joinGroupMutation.mutate(
        {
          manhom: group.manhom,
          masv: currentMasv,
          memberInfo: {
            hoten: currentFullName,
            email: user?.email,
          },
        },
        {
          onSuccess: () => {
            toast.success(`Đã tham gia Nhóm #${group.manhom} thành công!`)
          },
          onError: (err: any) => {
            toast.error(err?.message || 'Không thể tham gia nhóm. Vui lòng thử lại.')
          },
        },
      )
    }
  }

  const handleLeave = async (group: AssignmentGroup) => {
    const ok = await confirm({
      title: 'Rời khỏi nhóm',
      description: `Bạn có chắc muốn rời khỏi Nhóm #${group.manhom}? Nếu nhóm không còn thành viên, đề tài có thể bị hủy.`,
      confirmText: 'Rời nhóm',
      variant: 'danger',
    })

    if (ok) {
      leaveGroupMutation.mutate(
        { manhom: group.manhom, masv: currentMasv },
        {
          onSuccess: () => {
            toast.info(`Bạn đã rời khỏi Nhóm #${group.manhom}.`)
          },
          onError: (err: any) => {
            toast.error(err?.message || 'Rời nhóm thất bại.')
          },
        },
      )
    }
  }

  const handleDelete = async (group: AssignmentGroup) => {
    const ok = await confirm({
      title: 'Xóa nhóm làm bài',
      description: `Bạn có chắc chắn muốn xóa Nhóm #${group.manhom} ("${group.deTai}")? Toàn bộ danh sách thành viên sẽ bị xóa.`,
      confirmText: 'Xóa nhóm',
      variant: 'danger',
    })

    if (ok) {
      deleteGroupMutation.mutate(group.manhom, {
        onSuccess: () => {
          toast.success(`Đã xóa Nhóm #${group.manhom} thành công.`)
        },
        onError: (err: any) => {
          toast.error(err?.message || 'Không thể xóa nhóm. Bạn có thể không có quyền thực hiện thao tác này.')
        },
      })
    }
  }

  const filteredGroups = groups.filter((g) => {
    if (!searchTerm) return true
    const term = searchTerm.toLowerCase()
    const matchTopic = g.deTai?.toLowerCase().includes(term)
    const matchMember = g.members?.some(
      (m) =>
        m.hoten?.toLowerCase().includes(term) ||
        String(m.masv).includes(term) ||
        m.lop?.toLowerCase().includes(term),
    )
    return matchTopic || matchMember
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl border bg-card p-6 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between border-b pb-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-foreground">
                  Nhóm Làm Bài Tập
                </h2>
                <Badge variant="secondary" className="text-xs font-mono">
                  Mã BT: {assignment.id}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                {assignment.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto py-4 space-y-6 pr-1">
          {/* Section 1: User's Group Status Card */}
          {myGroup ? (
            <div className="rounded-xl border-2 border-primary/30 bg-primary/5 p-4 transition-all">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-primary/10">
                <div className="flex items-center gap-2">
                  <Badge className="bg-primary text-primary-foreground hover:bg-primary font-semibold text-xs">
                    <UserCheck className="h-3 w-3 mr-1" /> Nhóm của bạn
                  </Badge>
                  <span className="text-sm font-bold text-foreground">
                    Nhóm #{myGroup.manhom}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {editingGroupId !== myGroup.manhom && (
                    <Button
                      variant="ghost"
                      size="xs"
                      className="text-xs text-muted-foreground hover:text-foreground"
                      onClick={() => handleStartEdit(myGroup)}
                    >
                      <Edit2 className="h-3.5 w-3.5 mr-1" /> Sửa đề tài
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="xs"
                    className="text-xs text-destructive hover:bg-destructive/10 border-destructive/30"
                    onClick={() => handleLeave(myGroup)}
                    disabled={leaveGroupMutation.isPending}
                  >
                    <LogOut className="h-3.5 w-3.5 mr-1" /> Rời nhóm
                  </Button>
                </div>
              </div>

              {/* Topic */}
              <div className="mt-3">
                {editingGroupId === myGroup.manhom ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={editingTopic}
                      onChange={(e) => setEditingTopic(e.target.value)}
                      placeholder="Nhập tên đề tài nhóm..."
                      className="h-8 text-xs"
                      autoFocus
                    />
                    <Button
                      size="xs"
                      onClick={() => handleSaveEdit(myGroup.manhom)}
                      disabled={updateGroupMutation.isPending}
                    >
                      <Check className="h-3.5 w-3.5 mr-1" /> Lưu
                    </Button>
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={handleCancelEdit}
                    >
                      Hủy
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-start gap-2">
                    <FolderGit2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    <div>
                      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                        Đề tài nghiên cứu / đồ án:
                      </span>
                      <p className="text-sm font-medium text-foreground mt-0.5">
                        {myGroup.deTai}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Members */}
              <div className="mt-4 pt-3 border-t border-primary/10">
                <span className="text-xs font-semibold text-muted-foreground mb-2 block">
                  Thành viên nhóm ({myGroup.members?.length || 0}):
                </span>
                <div className="flex flex-wrap gap-2">
                  {myGroup.members?.map((m) => {
                    const isMe = Number(m.masv) === currentMasv
                    return (
                      <div
                        key={m.masv}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium ${
                          isMe
                            ? 'bg-primary/15 border-primary/40 text-primary font-bold'
                            : 'bg-background border-border text-foreground'
                        }`}
                      >
                        <span>{m.hoten}</span>
                        <span className="text-muted-foreground font-mono">
                          ({m.masv})
                        </span>
                        {m.lop && (
                          <Badge variant="outline" className="text-[10px] py-0 px-1 font-mono">
                            {m.lop}
                          </Badge>
                        )}
                        {isMe && <Badge className="text-[10px] py-0 px-1">Bạn</Badge>}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-muted-foreground/30 bg-muted/20 p-4 text-center">
              <p className="text-xs text-muted-foreground">
                Bạn chưa tham gia nhóm nào cho bài tập này. Hãy tham gia một nhóm bên dưới hoặc tạo nhóm mới để cùng thảo luận và nộp bài.
              </p>
              {!isCreating && (
                <Button
                  size="sm"
                  className="mt-3 text-xs"
                  onClick={handleStartCreate}
                >
                  <Plus className="h-3.5 w-3.5 mr-1.5" /> Tạo nhóm mới ngay
                </Button>
              )}
            </div>
          )}

          {/* Section 2: Create Group Inline Form */}
          {isCreating && (
            <form
              onSubmit={handleCreateGroup}
              className="rounded-xl border border-primary/30 bg-card p-4 shadow-xs space-y-3 animate-in fade-in duration-200"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Đăng ký nhóm & Đề tài mới
                </h3>
                <button
                  type="button"
                  onClick={handleCancelCreate}
                  className="text-muted-foreground hover:text-foreground p-1"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  Tên đề tài / Hướng nghiên cứu *
                </label>
                <Input
                  required
                  placeholder="VD: Xây dựng ứng dụng quản lý lịch học và đồ án..."
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                  className="h-9 text-xs"
                  autoFocus
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={handleCancelCreate}
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  size="xs"
                  disabled={createGroupMutation.isPending}
                >
                  {createGroupMutation.isPending ? 'Đang tạo...' : 'Xác nhận tạo nhóm'}
                </Button>
              </div>
            </form>
          )}

          {/* Section 3: All Groups List */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-foreground">
                  Danh sách nhóm đã đăng ký
                </h3>
                <Badge variant="outline" className="text-xs">
                  {groups.length} nhóm
                </Badge>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative w-full sm:w-56">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Tìm theo đề tài, thành viên..."
                    className="pl-8 h-8 text-xs"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                {!myGroup && !isCreating && (
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={handleStartCreate}
                    className="shrink-0 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" /> Tạo nhóm
                  </Button>
                )}
              </div>
            </div>

            {/* Error State */}
            {error && (
              <ErrorState
                title="Lỗi tải danh sách nhóm"
                message={error.message || 'Không thể lấy dữ liệu nhóm bài tập.'}
                onRetry={() => refetch()}
                isRetrying={isFetching}
              />
            )}

            {/* Loading State */}
            {isLoading ? (
              <LoadingState type="skeleton" count={3} />
            ) : (
              <div className="space-y-2.5">
                {filteredGroups.map((group) => {
                  const isCurrent = myGroup?.manhom === group.manhom
                  const memberCount = group.members?.length || 0

                  return (
                    <div
                      key={group.manhom}
                      className={`group rounded-xl border bg-card p-3.5 transition-all hover:shadow-xs ${
                        isCurrent ? 'border-primary/50 bg-primary/5' : ''
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        {/* Group Info */}
                        <div className="space-y-1.5 flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold font-mono text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                              Nhóm #{group.manhom}
                            </span>
                            <span className="text-xs font-semibold text-foreground break-words line-clamp-1">
                              {group.deTai}
                            </span>
                            {isCurrent && (
                              <Badge className="text-[10px] py-0 px-1.5 bg-primary">
                                Nhóm của bạn
                              </Badge>
                            )}
                          </div>

                          {/* Member Chips */}
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <span className="text-[11px] text-muted-foreground mr-1">
                              {memberCount} thành viên:
                            </span>
                            {group.members && group.members.length > 0 ? (
                              group.members.map((m) => (
                                <span
                                  key={m.masv}
                                  className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] border ${
                                    Number(m.masv) === currentMasv
                                      ? 'bg-primary/20 border-primary/40 font-bold text-primary'
                                      : 'bg-muted/40 border-muted text-muted-foreground'
                                  }`}
                                  title={m.email || undefined}
                                >
                                  {m.hoten}
                                </span>
                              ))
                            ) : (
                              <span className="text-[11px] text-muted-foreground italic">
                                Chưa có thành viên
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0">
                          {!myGroup ? (
                            <Button
                              size="xs"
                              className="text-xs"
                              onClick={() => handleJoin(group)}
                              disabled={joinGroupMutation.isPending}
                            >
                              <UserPlus className="h-3.5 w-3.5 mr-1" /> Tham gia
                            </Button>
                          ) : isCurrent ? (
                            <Button
                              variant="ghost"
                              size="xs"
                              className="text-xs text-destructive hover:bg-destructive/10"
                              onClick={() => handleLeave(group)}
                              disabled={leaveGroupMutation.isPending}
                            >
                              <LogOut className="h-3.5 w-3.5 mr-1" /> Rời nhóm
                            </Button>
                          ) : null}

                          {isLecturerOrAdmin && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-destructive"
                              onClick={() => handleDelete(group)}
                              title="Xóa nhóm (Quyền GV/Admin)"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}

                {filteredGroups.length === 0 && !isLoading && (
                  <EmptyState
                    title="Chưa có nhóm nào"
                    description={
                      searchTerm
                        ? `Không tìm thấy nhóm phù hợp với từ khóa "${searchTerm}".`
                        : 'Chưa có nhóm làm bài nào được tạo cho bài tập này.'
                    }
                    actionLabel={!myGroup ? 'Tạo nhóm đầu tiên' : undefined}
                    onAction={!myGroup ? handleStartCreate : undefined}
                    icon={Users}
                  />
                )}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end border-t pt-3 shrink-0">
          <Button variant="outline" size="sm" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </div>
  )
}

