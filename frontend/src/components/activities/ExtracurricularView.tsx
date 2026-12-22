import { useState, useMemo } from 'react'
import {
  Flame,
  Award,
  Calendar,
  Clock,
  MapPin,
  Users,
  Search,
  CheckCircle2,
  ChevronDown,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  PlusCircle,
  BookmarkCheck,
} from 'lucide-react'
import { Card } from '@/components/ui/card'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useToast, useConfirm } from '@/components/shared'
import {
  useActivities,
  useDrlSummary,
  useToggleActivityRegistration,
  useAttendActivity,
} from '@/hooks/useActivities'
import type { ActivityCategory, DrlRuleStatus, ExtracurricularActivity } from '@/types/student'

/** Gom tiêu chí theo nhóm, vì điểm trần áp theo từng nhóm. */
function groupRules(rules: DrlRuleStatus[]) {
  const groups = new Map<string, { name: string; maxPoints?: number; rules: DrlRuleStatus[] }>()
  for (const rule of rules) {
    const name = rule.groupName ?? ''
    const group = groups.get(name) ?? { name, maxPoints: rule.groupMaxPoints, rules: [] }
    group.rules.push(rule)
    groups.set(name, group)
  }
  return [...groups.values()]
}

const PAGE_SIZE = 6

export function ExtracurricularView() {
  const [selectedCategory, setSelectedCategory] = useState<ActivityCategory | 'all' | 'registered' | 'missing'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [showCriteriaDetail, setShowCriteriaDetail] = useState(false)
  const [activeModalActivity, setActiveModalActivity] = useState<ExtracurricularActivity | null>(null)

  const { data: activities = [], isLoading } = useActivities()
  const { data: drlSummary, error: drlError } = useDrlSummary()
  const toggleRegistrationMutation = useToggleActivityRegistration()
  const attendMutation = useAttendActivity()
  const { toast } = useToast()
  const confirm = useConfirm()

  const handleToggleActivity = async (act: ExtracurricularActivity) => {
    if (act.attended) {
      toast.info('Hoạt động đã được xác nhận tham gia, không thể hủy.')
      return
    }
    if (act.registered) {
      const ok = await confirm({
        title: 'Hủy Đăng Ký Hoạt Động',
        description: `Bạn có chắc muốn hủy đăng ký tham gia hoạt động "${act.title}"? Điểm rèn luyện (+${act.drlPoints} ĐRL) sẽ không được tính.`,
        confirmText: 'Hủy đăng ký',
        variant: 'warning',
      })
      if (!ok) return
    }

    toggleRegistrationMutation.mutate(act.id, {
      onSuccess: () => {
        if (act.registered) {
          toast.info(`Đã hủy đăng ký "${act.title}".`)
        } else {
          toast.success(`Đăng ký thành công "${act.title}". Điểm được tính sau khi xác nhận tham gia.`)
        }
        if (activeModalActivity && activeModalActivity.id === act.id) {
          setActiveModalActivity((prev) => (prev ? { ...prev, registered: !prev.registered } : null))
        }
      },
      onError: (error) => toast.error(error.message || 'Thao tác không thành công. Vui lòng thử lại.'),
    })
  }

  // Sinh viên tự ghi nhận đã tham gia sau khi hoạt động diễn ra (điểm chỉ được tính từ lúc này)
  const handleAttend = (act: ExtracurricularActivity) => {
    attendMutation.mutate(act.id, {
      onSuccess: () => {
        toast.success(`Đã ghi nhận tham gia "${act.title}". Điểm rèn luyện đã được cộng.`)
        if (activeModalActivity?.id === act.id) {
          setActiveModalActivity((prev) => (prev ? { ...prev, attended: true } : null))
        }
      },
      onError: (error) => toast.error(error.message || 'Không ghi nhận được. Vui lòng thử lại.'),
    })
  }

  const selectCategory = (category: typeof selectedCategory) => {
    setSelectedCategory(category)
    setPage(1)
  }
  const search = (query: string) => {
    setSearchQuery(query)
    setPage(1)
  }

  // Filter activities
  const filteredActivities = useMemo(() => {
    // Mới nhất đứng trước; filter trả về mảng mới nên sort không đụng tới cache
    return activities.filter((act) => {
      // Category filter
      if (selectedCategory === 'registered' && !act.registered) return false
      if (selectedCategory === 'missing' && !act.gain) return false
      if (
        selectedCategory !== 'all' &&
        selectedCategory !== 'registered' &&
        selectedCategory !== 'missing' &&
        act.category !== selectedCategory
      ) {
        return false
      }

      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim()
        const matchTitle = act.title.toLowerCase().includes(q)
        const matchOrganizer = act.organizer.toLowerCase().includes(q)
        const matchLocation = act.location.toLowerCase().includes(q)
        const matchTag = act.tags?.some((t) => t.toLowerCase().includes(q))
        const matchCriterion = act.drlCriterion.toLowerCase().includes(q)
        return matchTitle || matchOrganizer || matchLocation || matchTag || matchCriterion
      }

      return true
    }).sort((a, b) => b.date.localeCompare(a.date))
  }, [activities, selectedCategory, searchQuery])

  const totalPages = Math.max(1, Math.ceil(filteredActivities.length / PAGE_SIZE))
  // Danh sách có thể ngắn lại (hủy đăng ký ở tab "Đã đăng ký") nên trang phải được kẹp lại
  const currentPage = Math.min(page, totalPages)
  const pageActivities = filteredActivities.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const registeredCount = activities.filter((a) => a.registered).length
  const missingCount = activities.filter((a) => a.gain).length

  // Category labels and badges
  const categoryConfig: Record<
    ActivityCategory,
    { label: string; color: string; badgeClass: string }
  > = {
    academic: {
      label: 'Học thuật & AI',
      color: 'from-sky-500 to-blue-700',
      badgeClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-900',
    },
    volunteer: {
      label: 'Tình nguyện & Hiến máu',
      color: 'from-rose-500 to-pink-600',
      badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900',
    },
    career: {
      label: 'Ngày hội việc làm',
      color: 'from-cyan-600 to-blue-700',
      badgeClass: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-300 dark:border-cyan-800',
    },
    sports_arts: {
      label: 'Thể thao & Văn nghệ',
      color: 'from-amber-500 to-orange-600',
      badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-900',
    },
    community: {
      label: 'Đoàn - Hội & Cộng đồng',
      color: 'from-emerald-500 to-teal-600',
      badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900',
    },
  }

  return (
    <div className="space-y-6">
      {/* 1. DRL SCORE OVERVIEW & TARGET CARD */}
      <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-r from-sky-500/10 via-blue-600/10 to-cyan-500/10 p-6 sm:p-8 backdrop-blur-sm shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          {/* Left score overview */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-sky-600 text-white uppercase tracking-wider shadow-xs">
                Điểm Rèn Luyện (ĐRL){drlSummary?.semester ? ` • Học kỳ ${drlSummary.semester}` : ''}
              </span>
            </div>

            <div className="flex items-baseline gap-3 pt-1">
              <h2 className="text-3xl sm:text-4xl font-black text-foreground">
                {drlSummary?.totalDrl ?? '—'}
                <span className="text-base sm:text-lg font-normal text-muted-foreground ml-1">/ 100 Điểm</span>
              </h2>
              <Badge className="bg-emerald-600 text-white font-bold text-xs px-2.5 py-0.5">
                Xếp Loại: {drlSummary?.rank ?? '—'}
              </Badge>
            </div>

            <p className="text-xs sm:text-sm text-muted-foreground max-w-xl">
              {drlError ? (
                <span role="alert" className="text-red-500">Không tải được điểm rèn luyện: {drlError.message}</span>
              ) : drlSummary?.nextRankName ? (
                <>
                  Cần thêm{' '}
                  <span className="font-bold text-sky-600 dark:text-sky-400">
                    {drlSummary.nextRankTarget - drlSummary.totalDrl} điểm
                  </span>{' '}
                  để đạt mức <span className="font-bold text-foreground">{drlSummary.nextRankName} (≥ {drlSummary.nextRankTarget} điểm)</span>.
                </>
              ) : null}
              {drlSummary?.projectedDrl !== undefined && drlSummary.projectedDrl > drlSummary.totalDrl && (
                <> Dự kiến đạt <span className="font-bold text-foreground">{drlSummary.projectedDrl} điểm</span> nếu tham gia đủ các hoạt động đã đăng ký.</>
              )}
            </p>
            {/* Thang xếp loại: các mốc đã đạt được tô đậm */}
            {drlSummary?.ranks && (
              <ol aria-label="Các mốc xếp loại" className="flex flex-wrap gap-1.5 pt-1 text-[11px]">
                {drlSummary.ranks
                  .filter((r) => r.min > 0)
                  .toReversed()
                  .map((r) => (
                    <li
                      key={r.name}
                      className={`rounded-full border px-2 py-0.5 ${
                        drlSummary.totalDrl >= r.min
                          ? 'border-sky-600 bg-sky-600 text-white'
                          : 'border-border/70 text-muted-foreground'
                      }`}
                    >
                      {r.name} ≥ {r.min}
                    </li>
                  ))}
              </ol>
            )}
          </div>

          {/* Right quick stats */}
          <div className="flex items-center gap-3 w-full lg:w-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowCriteriaDetail((prev) => !prev)}
              className="h-10 rounded-xl text-xs font-semibold gap-1.5 border-border/80 hover:bg-accent"
            >
              <Award className="h-4 w-4 text-amber-500" />
              <span>{showCriteriaDetail ? 'Ẩn 5 tiêu chí' : 'Xem 5 tiêu chí ĐRL'}</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${
                  showCriteriaDetail ? 'rotate-180' : ''
                }`}
              />
            </Button>

            <div className="p-3 rounded-xl bg-card border border-border/70 text-right min-w-[140px] shrink-0">
              <p className="text-[11px] text-muted-foreground font-medium">Hoạt động đã lưu</p>
              <p className="text-lg font-extrabold text-foreground flex items-center justify-end gap-1.5">
                <BookmarkCheck className="h-4 w-4 text-emerald-500" />
                <span>{registeredCount} sự kiện</span>
              </p>
            </div>
          </div>
        </div>

        {/* Expandable Breakdown of 5 Criteria */}
        {showCriteriaDetail && (
          <div className="pt-4 border-t border-border/60 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-start">
            {drlSummary?.criteriaBreakdown.map((item) => {
              const pct = Math.round((item.currentScore / item.maxScore) * 100)
              return (
                <div
                  key={item.criterionId}
                  className="p-3 rounded-xl bg-card/80 border border-border/60 space-y-1.5 [&:has(details[open])]:col-span-full"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-foreground">Tiêu chí {item.criterionId}</span>
                    <span className="font-semibold text-primary">
                      {item.currentScore}/{item.maxScore}đ
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground line-clamp-2 h-8 leading-tight">
                    {item.name}
                  </p>
                  <div className="w-full bg-muted rounded-full h-1.5 mt-1">
                    <div
                      className="bg-gradient-to-r from-sky-600 to-cyan-400 h-1.5 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {item.rules && (
                    <details className="text-[11px]">
                      <summary className="cursor-pointer text-muted-foreground">
                        {item.rules.filter((r) => r.status === 'missing').length} tiêu chí chưa đạt
                      </summary>
                      <div className="mt-1.5 max-h-72 space-y-2 overflow-y-auto">
                        {groupRules(item.rules).map((group) => (
                          <div key={group.name}>
                            {group.name && (
                              <p className="font-bold text-foreground">
                                {group.name} <span className="font-normal text-muted-foreground">(tối đa {group.maxPoints}đ)</span>
                              </p>
                            )}
                            <ul className="space-y-1">
                              {group.rules.map((rule) => (
                                <li key={rule.id} className={rule.status === 'missing' ? 'text-muted-foreground' : 'font-semibold text-foreground'}>
                                  {rule.status === 'earned' ? '✓ ' : rule.status === 'planned' ? '◷ ' : '○ '}
                                  {rule.name} ({rule.maxPoints}đ)
                                  {rule.status === 'missing' && activities.some((a) => a.drlCriterion.includes(rule.name)) && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        selectCategory('all')
                                        search(rule.name)
                                      }}
                                      className="ml-1 font-semibold text-sky-600 dark:text-sky-400 underline"
                                    >
                                      Xem hoạt động
                                    </button>
                                  )}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* 2. SEARCH & CATEGORY FILTER TABS */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs scrollbar-none">
          <Button
            variant={selectedCategory === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => selectCategory('all')}
            className={`rounded-full h-8 text-xs font-semibold px-3.5 ${
              selectedCategory === 'all'
                ? 'bg-sky-600 hover:bg-sky-700 text-white shadow-xs'
                : 'text-muted-foreground'
            }`}
          >
            Tất cả ({activities.length})
          </Button>

          <Button
            variant={selectedCategory === 'registered' ? 'default' : 'outline'}
            size="sm"
            onClick={() => selectCategory('registered')}
            className={`rounded-full h-8 text-xs font-semibold px-3.5 gap-1.5 ${
              selectedCategory === 'registered'
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                : 'text-muted-foreground'
            }`}
          >
            <BookmarkCheck className="h-3.5 w-3.5" />
            <span>Đã đăng ký ({registeredCount})</span>
          </Button>

          {(missingCount > 0 || selectedCategory === 'missing') && (
            <Button
              variant={selectedCategory === 'missing' ? 'default' : 'outline'}
              size="sm"
              onClick={() => selectCategory('missing')}
              className={`rounded-full h-8 text-xs font-semibold px-3.5 whitespace-nowrap ${
                selectedCategory === 'missing' ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs' : 'text-muted-foreground'
              }`}
            >
              🎯 Bù điểm thiếu ({missingCount})
            </Button>
          )}

          {(Object.keys(categoryConfig) as ActivityCategory[]).map((catKey) => {
            const isAct = selectedCategory === catKey
            return (
              <Button
                key={catKey}
                variant={isAct ? 'default' : 'outline'}
                size="sm"
                onClick={() => selectCategory(catKey)}
                className={`rounded-full h-8 text-xs font-semibold px-3.5 whitespace-nowrap ${
                  isAct
                    ? 'bg-sky-600 hover:bg-sky-700 text-white shadow-xs'
                    : 'text-muted-foreground'
                }`}
              >
                {categoryConfig[catKey].label}
              </Button>
            )
          })}
        </div>

        {/* Search input */}
        <div className="relative w-full md:w-72 shrink-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => search(e.target.value)}
            placeholder="Tìm sự kiện, địa điểm, tiêu chí..."
            className="pl-9 h-9 rounded-xl text-xs bg-card"
          />
        </div>
      </div>

      {/* 3. ACTIVITIES LIST GRID */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-64 rounded-2xl border bg-muted/30 animate-pulse" />
          ))}
        </div>
      ) : filteredActivities.length === 0 ? (
        <div className="p-16 text-center rounded-2xl border bg-card/60 space-y-3">
          <Flame className="h-10 w-10 text-muted-foreground/40 mx-auto" />
          <h3 className="font-bold text-base text-foreground">Không tìm thấy hoạt động nào</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            Không có sự kiện ngoại khóa nào khớp với tiêu chí tìm kiếm hoặc bộ lọc hiện tại.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              selectCategory('all')
              search('')
            }}
            className="rounded-xl text-xs mt-2"
          >
            Xóa bộ lọc
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {pageActivities.map((act) => {
            const catInfo = categoryConfig[act.category]
            const isReg = act.registered

            return (
              <Card
                key={act.id}
                className="group relative overflow-hidden rounded-2xl border border-border/80 bg-card hover:border-sky-500/50 hover:shadow-lg transition-all duration-200 flex flex-col justify-between"
              >
                {/* Top header & DRL Points Badge */}
                <div className="p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="outline" className={`text-[11px] font-semibold ${catInfo.badgeClass}`}>
                      {catInfo.label}
                    </Badge>

                    {/* DRL Points chip */}
                    <div className="flex shrink-0 whitespace-nowrap items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-500/10 text-sky-700 dark:text-sky-300 font-extrabold text-xs border border-sky-500/20 shadow-2xs">
                      <Sparkles className="h-3 w-3" />
                      <span>{act.gain ? `🎯 +${act.gain} ĐRL` : `+${act.drlPoints} ĐRL`}</span>
                    </div>
                  </div>

                  {/* Title & Organizer */}
                  <div>
                    <h3
                      onClick={() => setActiveModalActivity(act)}
                      className="font-bold text-base text-foreground line-clamp-2 hover:text-sky-600 dark:hover:text-sky-400 cursor-pointer transition-colors"
                      title={act.title}
                    >
                      {act.title}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1 truncate">
                      Tổ chức: <span className="font-medium text-foreground/80">{act.organizer}</span>
                    </p>
                  </div>

                  {/* Date, Time & Location */}
                  <div className="space-y-1.5 text-xs text-muted-foreground pt-1 border-t border-border/50">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                      <span className="font-medium text-foreground">
                        {new Date(act.date).toLocaleDateString('vi-VN', {
                          weekday: 'long',
                          day: 'numeric',
                          month: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
                      <span>{act.time}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
                      <span className="truncate">{act.location}</span>
                    </div>
                  </div>

                  {/* Criterion note */}
                  <p className="text-[11px] text-muted-foreground/80 italic line-clamp-1 bg-muted/40 p-1.5 rounded-lg">
                    {act.drlCriterion}
                  </p>
                </div>

                {/* Bottom Registration & Action Area */}
                <div className="p-4 border-t border-border/60 bg-muted/15 space-y-2.5">
                  {act.maxParticipants && (
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        <span>Đã đăng ký:</span>
                      </div>
                      <span className="font-semibold text-foreground">
                        {act.registeredCount} / {act.maxParticipants}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <Button
                      variant={isReg ? 'secondary' : 'default'}
                      size="sm"
                      onClick={() => handleToggleActivity(act)}
                      disabled={toggleRegistrationMutation.isPending || act.attended}
                      className={`flex-1 rounded-xl text-xs font-semibold h-9 transition-colors ${
                        isReg
                          ? 'border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600'
                          : 'bg-sky-600 hover:bg-sky-700 text-white shadow-xs'
                      }`}
                      title={isReg ? 'Bấm để hủy đăng ký' : 'Bấm để đăng ký'}
                    >
                      {isReg ? (
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                          <span>{act.attended ? 'Đã tham gia' : 'Đã lưu vào lịch (Hủy)'}</span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5">
                          <PlusCircle className="h-3.5 w-3.5" />
                          <span>Đăng ký tham gia</span>
                        </span>
                      )}
                    </Button>

                    {isReg && !act.attended && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleAttend(act)}
                        disabled={attendMutation.isPending}
                        className="rounded-xl text-xs font-semibold h-9"
                        title="Bấm sau khi bạn đã tham gia hoạt động"
                      >
                        Đã tham gia
                      </Button>
                    )}

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveModalActivity(act)}
                      className="rounded-xl text-xs h-9 px-3"
                    >
                      Chi tiết
                    </Button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {!isLoading && totalPages > 1 && (
        <nav aria-label="Phân trang hoạt động" className="flex items-center justify-center gap-3 text-xs">
          <Button variant="outline" size="sm" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} className="rounded-xl gap-1">
            <ChevronLeft className="h-4 w-4" />
            Trang trước
          </Button>
          <span aria-live="polite" className="text-muted-foreground">
            Trang {currentPage} / {totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)} className="rounded-xl gap-1">
            Trang sau
            <ChevronRight className="h-4 w-4" />
          </Button>
        </nav>
      )}

      {/* 4. MODAL CHI TIẾT SỰ KIỆN NGOẠI KHÓA */}
      <Dialog open={activeModalActivity !== null} onOpenChange={(open) => !open && setActiveModalActivity(null)}>
        {activeModalActivity && (
          <DialogContent>
            <DialogHeader>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className={`text-xs font-semibold ${categoryConfig[activeModalActivity.category].badgeClass}`}>
                  {categoryConfig[activeModalActivity.category].label}
                </Badge>
                <Badge className="bg-sky-600 text-white text-xs font-bold">
                  +{activeModalActivity.drlPoints} ĐRL
                </Badge>
              </div>
              <DialogTitle>{activeModalActivity.title}</DialogTitle>
              <DialogDescription>
                Đơn vị tổ chức: <span className="font-semibold text-foreground">{activeModalActivity.organizer}</span>
              </DialogDescription>
            </DialogHeader>

            <DialogBody className="space-y-4">
              {/* Content specifics */}
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 p-4 rounded-xl bg-muted/30 border border-border/60 text-xs">
                <dt className="text-muted-foreground">Thời gian:</dt>
                <dd className="text-right font-bold text-foreground">
                  {new Date(activeModalActivity.date).toLocaleDateString('vi-VN', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'numeric',
                    year: 'numeric',
                  })}
                  {' • '}{activeModalActivity.time}
                </dd>
                <dt className="text-muted-foreground">Địa điểm:</dt>
                <dd className="text-right font-bold text-foreground">{activeModalActivity.location}</dd>
                <dt className="text-muted-foreground">Mục tiêu ĐRL:</dt>
                <dd className="text-right font-medium text-sky-600 dark:text-sky-400">{activeModalActivity.drlCriterion}</dd>
              </dl>

              {/* Description */}
              <div className="space-y-1.5 text-xs">
                <h4 className="font-bold text-foreground">Mô tả chương trình:</h4>
                <p className="text-muted-foreground leading-relaxed whitespace-pre-line break-words">
                  {activeModalActivity.description}
                </p>
              </div>

              {/* Tags */}
              {activeModalActivity.tags && activeModalActivity.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeModalActivity.tags.map((tag, idx) => (
                    <Badge key={idx} variant="secondary" className="text-[10px]">
                      #{tag}
                    </Badge>
                  ))}
                </div>
              )}
            </DialogBody>

            <DialogFooter>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveModalActivity(null)}
                className="rounded-xl text-xs"
              >
                Đóng
              </Button>

              <Button
                size="sm"
                disabled={toggleRegistrationMutation.isPending || activeModalActivity.attended}
                onClick={() => handleToggleActivity(activeModalActivity)}
                className={`rounded-xl text-xs font-semibold ${
                  activeModalActivity.registered
                    ? 'bg-muted text-foreground hover:bg-rose-100 dark:hover:bg-rose-950/60 hover:text-rose-600'
                    : 'bg-sky-600 hover:bg-sky-700 text-white'
                }`}
              >
                {activeModalActivity.attended ? 'Đã tham gia' : activeModalActivity.registered ? 'Hủy đăng ký' : 'Xác nhận đăng ký'}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  )
}
