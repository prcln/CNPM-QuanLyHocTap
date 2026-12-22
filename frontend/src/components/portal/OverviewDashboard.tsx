import React from 'react'
import { ArrowRight } from 'lucide-react'
import { useStudyStats } from '@/hooks/useStudyStats'
import { useAssignments, useToggleAssignmentStatus } from '@/hooks/useAssignments'
import { useGrades } from '@/hooks/useGrades'
import { useActivities } from '@/hooks/useActivities'
import { InDevelopmentBadge } from '@/components/shared/InDevelopment'
import { useMyClasses, useMySchedule } from '@/hooks/useEnrollment'
import { useReminderSettings } from '@/hooks/useNotifications'
import { useAuth } from '@/context/AuthContext'
import { getAcademicStanding } from '@/lib/score.utils'
import { DEFAULT_TIMEZONE, formatDeadlineInTimezone } from '@/lib/deadline.utils'
import { countLetterGroups, dayLabel, findNextSessions, groupDeadlines, parseDeadline } from '@/lib/dashboard'
import type { Assignment } from '@/types/student'
import type { PortalTab } from './Sidebar'

interface OverviewDashboardProps {
  onNavigateTab: (tab: PortalTab) => void
}

const GPA_GOAL = 3.6
const MAX_PER_GROUP = 3

const shortDate = (date: Date) => date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })

interface QueryState {
  isLoading: boolean
  isError: boolean
  refetch: () => unknown
}

interface PanelProps {
  title: string
  aside?: React.ReactNode
  query: QueryState
  link: { label: string; onClick: () => void }
  className?: string
  children: React.ReactNode
}

const Panel: React.FC<PanelProps> = ({ title, aside, query, link, className = '', children }) => (
  <section className={`flex flex-col rounded-xl border border-border bg-card p-4 ${className}`}>
    <header className="mb-3 flex items-baseline justify-between gap-2">
      <h2 className="text-sm font-bold text-foreground">{title}</h2>
      <div className="text-xs text-muted-foreground">{aside}</div>
    </header>
    <div className="flex-1">
      {query.isLoading ? (
        <p className="text-sm text-muted-foreground">Đang tải...</p>
      ) : query.isError ? (
        <p className="text-sm text-muted-foreground" role="alert">
          Không tải được dữ liệu.{' '}
          <button type="button" className="font-medium text-primary underline cursor-pointer" onClick={() => query.refetch()}>
            Thử lại
          </button>
        </p>
      ) : (
        children
      )}
    </div>
    <button
      type="button"
      onClick={link.onClick}
      className="mt-3 flex items-center gap-1 self-end text-xs font-medium text-primary hover:underline cursor-pointer"
    >
      {link.label}
      <ArrowRight className="h-3.5 w-3.5" />
    </button>
  </section>
)

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({ onNavigateTab }) => {
  const { user } = useAuth()
  const stats = useStudyStats()
  const grades = useGrades()
  const assignments = useAssignments()
  const classes = useMyClasses()
  const schedule = useMySchedule()
  const activities = useActivities()
  const reminderSettings = useReminderSettings()
  const activeTimezone = reminderSettings.data?.timezone ?? DEFAULT_TIMEZONE
  const toggleAssignment = useToggleAssignmentStatus()

  const now = new Date()
  const next = findNextSessions(schedule.data ?? [], now)
  const deadlines = groupDeadlines(assignments.data ?? [], now)
  const letters = countLetterGroups((grades.data ?? []).map((g) => g.letterGrade ?? ''))

  // Không hiện GPA khi chưa có điểm nào
  const gpa = grades.data?.some((g) => g.overallScore !== null) ? stats.data?.overallGpa4 : undefined
  const goalPercent = gpa === undefined ? 0 : Math.round((gpa / GPA_GOAL) * 100)

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const upcomingActivities = (activities.data ?? [])
    .filter((a) => parseDeadline(a.date) >= startOfToday)
    .slice(0, MAX_PER_GROUP)

  const totalCredits = (classes.data ?? []).reduce((sum, c) => sum + c.credits, 0)
  const courseName = (a: Assignment) => classes.data?.find((c) => c.classId === a.classId)?.name

  const renderGroup = (label: string, items: Assignment[], tone: string) =>
    items.length > 0 && (
      <div>
        <h3 className={`mb-1 text-xs font-semibold ${tone}`}>
          {label} ({items.length})
        </h3>
        <ul className="divide-y divide-border">
          {items.slice(0, MAX_PER_GROUP).map((a) => (
            <li key={a.id} className="flex items-center gap-3 py-2">
              <button
                type="button"
                onClick={() => toggleAssignment.mutate(a.id)}
                className="h-4 w-4 shrink-0 rounded border-2 border-border hover:border-primary cursor-pointer"
                aria-label={`Đánh dấu hoàn thành: ${a.title}`}
              />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{a.title}</span>
              <span className="hidden max-w-[40%] truncate text-xs text-muted-foreground sm:block">{courseName(a)}</span>
              <span className={`shrink-0 text-xs tabular-nums ${tone}`}>
                {formatDeadlineInTimezone(a.dueDate, activeTimezone)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    )

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-baseline gap-x-3">
        <h1 className="text-xl font-bold text-foreground">Xin chào, {user?.fullName || user?.username}</h1>
        <p className="text-sm text-muted-foreground">
          {now.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel
          title={next.isToday ? 'Hôm nay' : `Hôm nay trống · Lớp tiếp theo: ${dayLabel(next.day)}`}
          query={schedule}
          link={{ label: 'Xem TKB tuần', onClick: () => onNavigateTab('schedule') }}
          className="lg:col-span-2"
        >
          {next.sessions.length === 0 ? (
            <p className="text-sm text-muted-foreground">Chưa có lịch học.</p>
          ) : (
            <ul className="divide-y divide-border">
              {next.sessions.map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-2 text-sm">
                  <span className="w-28 shrink-0 font-semibold tabular-nums">{s.time}</span>
                  <span className="min-w-0 flex-1 truncate">{s.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{s.room}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="GPA tạm tính"
          aside={gpa !== undefined && getAcademicStanding(gpa).text}
          query={grades.isLoading || stats.isLoading ? { ...grades, isLoading: true } : grades.isError ? grades : stats}
          link={{ label: 'Dự đoán điểm', onClick: () => onNavigateTab('simulator') }}
        >
          {gpa === undefined ? (
            <p className="text-sm text-muted-foreground">Chưa có điểm.</p>
          ) : (
            <div className="space-y-2">
              <p className="text-3xl font-black tabular-nums">
                {gpa.toFixed(2)}
                <span className="ml-1 text-xs font-normal text-muted-foreground">/ 4.0</span>
              </p>
              <div className="h-1.5 rounded-full bg-muted">
                <div className="h-1.5 rounded-full bg-primary" style={{ width: `${Math.min(100, goalPercent)}%` }} />
              </div>
              <p className="text-xs text-muted-foreground">
                {goalPercent}% mục tiêu {GPA_GOAL.toFixed(2)}
              </p>
              <p className="text-xs tabular-nums">
                {Object.entries(letters)
                  .map(([letter, count]) => `${letter} ${count}`)
                  .join(' · ')}
              </p>
            </div>
          )}
        </Panel>

        <Panel
          title="Việc cần làm"
          query={assignments}
          link={{ label: `Tất cả bài tập (${assignments.data?.length ?? 0})`, onClick: () => onNavigateTab('assignments') }}
          className="lg:col-span-2"
        >
          {deadlines.overdue.length + deadlines.upcoming.length === 0 ? (
            <p className="text-sm text-muted-foreground">Không còn bài tập nào chưa nộp.</p>
          ) : (
            <div className="space-y-3">
              {renderGroup('Quá hạn', deadlines.overdue, 'text-rose-600 dark:text-rose-400')}
              {renderGroup('Sắp tới', deadlines.upcoming, 'text-amber-600 dark:text-amber-400')}
            </div>
          )}
        </Panel>

        <Panel
          title="Hoạt động"
          aside={<InDevelopmentBadge />}
          query={activities}
          link={{ label: 'Xem hoạt động', onClick: () => onNavigateTab('activities') }}
        >
          {upcomingActivities.length === 0 ? (
            <p className="text-sm text-muted-foreground">Không có hoạt động sắp tới.</p>
          ) : (
            <ul className="divide-y divide-border">
              {upcomingActivities.map((a) => (
                <li key={a.id} className="flex items-center gap-2 py-2 text-sm">
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{shortDate(parseDeadline(a.date))}</span>
                  <span className="min-w-0 flex-1 truncate" title={a.title}>
                    {a.title}
                  </span>
                  <span className="shrink-0 text-xs font-semibold">+{a.drlPoints}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Lớp đang tham gia"
          aside={classes.data && `${classes.data.length} lớp · ${totalCredits} tín chỉ`}
          query={classes}
          link={{ label: 'Xem học phần', onClick: () => onNavigateTab('courses') }}
          className="lg:col-span-3"
        >
          {classes.data?.length ? (
            <ul className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-4">
              {classes.data.map((c) => (
                <li key={c.classId} className="truncate text-sm" title={c.name}>
                  <span className="mr-2 text-xs font-semibold text-muted-foreground">{c.code}</span>
                  {c.name}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Chưa đăng ký lớp nào.</p>
          )}
        </Panel>
      </div>
    </div>
  )
}
