import { useState, useMemo } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  BookOpen,
  CalendarDays,
  Layers,
  Flame,
  ArrowRight,
  MapPin,
  Calendar,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/context/AuthContext'
import { useSchedule, useSemesters } from '@/hooks/useSchedule'
import { ErrorState } from '@/components/shared'
import { classTypeLabel, dayName, dayOfIso, formatWeeks, placeLabel, sessionsOn, todayInVietnam, weekOf } from '@/lib/schedule'
import { ScheduleAdmin } from './ScheduleAdmin'
import { useAssignments } from '@/hooks/useAssignments'
import { useActivities, useToggleActivityRegistration } from '@/hooks/useActivities'
import { InDevelopmentBadge } from '@/components/shared/InDevelopment'

type ViewMode = 'calendar' | 'detail'
type SubTab = 'schedule' | 'teaching_assistants' | 'textbooks' | 'manage'

interface ScheduleViewProps {
  onNavigateActivities?: () => void
}

export function ScheduleView({ onNavigateActivities }: ScheduleViewProps) {
  const { user } = useAuth()
  const { data: sessions = [], error: scheduleError, refetch } = useSchedule(user?.role)
  const { data: semesters = [] } = useSemesters()
  const [pickedSemester, setPickedSemester] = useState('')
  const { data: assignments = [] } = useAssignments()
  const { data: activities = [] } = useActivities()
  const toggleActivityMutation = useToggleActivityRegistration()

  const [activeSubTab, setActiveSubTab] = useState<SubTab>('schedule')
  const [viewMode, setViewMode] = useState<ViewMode>('calendar')

  // "Hôm nay" theo giờ Việt Nam, đổi sang Date địa phương để vẽ lịch tháng
  const todayIso = todayInVietnam()
  const parseIso = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number)
    return new Date(y, m - 1, d)
  }
  const [currentDate, setCurrentDate] = useState(() => parseIso(todayIso))
  const [selectedDate, setSelectedDate] = useState(() => parseIso(todayIso))

  const currentYear = currentDate.getFullYear()
  const currentMonth = currentDate.getMonth() // 0-indexed

  // Navigate month
  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth - 1, 1))
  }

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth + 1, 1))
  }

  const handleToday = () => {
    const today = parseIso(todayIso)
    setCurrentDate(today)
    setSelectedDate(today)
  }

  // Generate calendar grid for currentMonth
  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1)
    const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0)

    let startingDayIndex = firstDayOfMonth.getDay() - 1
    if (startingDayIndex < 0) startingDayIndex = 6 // Sunday is column index 6

    const totalDaysInMonth = lastDayOfMonth.getDate()
    const prevMonthLastDay = new Date(currentYear, currentMonth, 0).getDate()
    const days: { date: Date; isCurrentMonth: boolean; dayNumber: number }[] = []

    for (let i = startingDayIndex - 1; i >= 0; i--) {
      const d = prevMonthLastDay - i
      days.push({
        date: new Date(currentYear, currentMonth - 1, d),
        isCurrentMonth: false,
        dayNumber: d,
      })
    }

    for (let d = 1; d <= totalDaysInMonth; d++) {
      days.push({
        date: new Date(currentYear, currentMonth, d),
        isCurrentMonth: true,
        dayNumber: d,
      })
    }

    const remaining = (7 - (days.length % 7)) % 7
    for (let d = 1; d <= remaining; d++) {
      days.push({
        date: new Date(currentYear, currentMonth + 1, d),
        isCurrentMonth: false,
        dayNumber: d,
      })
    }

    return days
  }, [currentYear, currentMonth])

  // Format date string YYYY-MM-DD
  const formatDateStr = (date: Date): string => {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }

  // Get activities on a specific date
  const getActivitiesForDate = (date: Date) => {
    const dateStr = formatDateStr(date)
    return activities.filter((a) => a.date === dateStr)
  }

  const isToday = (date: Date) => formatDateStr(date) === todayIso

  // Check if date is selected
  const isSelected = (date: Date) => {
    return (
      date.getDate() === selectedDate.getDate() &&
      date.getMonth() === selectedDate.getMonth() &&
      date.getFullYear() === selectedDate.getFullYear()
    )
  }

  // Lịch tháng và bảng chi tiết cùng đọc một mảng `sessions`
  const selectedDateStr = formatDateStr(selectedDate)
  const selectedDaySessions = sessionsOn(sessions, semesters, selectedDateStr)
  const selectedSemester = semesters.find((s) => weekOf(s, selectedDateStr) !== null)
  const currentSemester =
    semesters.find((s) => weekOf(s, todayIso) !== null)?.hocKy ?? semesters[semesters.length - 1]?.hocKy
  const semesterCodes = [...new Set([...semesters.map((s) => s.hocKy), ...sessions.map((s) => s.hocKy)])].sort()
  const listSemester = pickedSemester || currentSemester || semesterCodes[semesterCodes.length - 1] || ''
  const listSessions = sessions.filter((s) => s.hocKy === listSemester)

  const selectedDayActivities = getActivitiesForDate(selectedDate)

  // Deadlines on selected date
  const selectedDayAssignments = assignments.filter((a) =>
    a.dueDate.startsWith(selectedDateStr)
  )

  return (
    <div className="space-y-8">
      {/* Top Tabs - HUST Style: [Thời khoá biểu] [Lớp trợ giảng] [Sách giáo trình] */}
      <div className="flex items-center gap-8 border-b border-border/80 text-sm font-semibold">
        <button
          onClick={() => setActiveSubTab('schedule')}
          className={`relative pb-3 transition-colors ${
            activeSubTab === 'schedule'
              ? 'text-sky-600 dark:text-sky-400 font-bold border-b-2 border-sky-600 dark:border-sky-400'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Thời khoá biểu
        </button>
        <button
          onClick={() => setActiveSubTab('teaching_assistants')}
          className={`relative pb-3 transition-colors ${
            activeSubTab === 'teaching_assistants'
              ? 'text-sky-600 dark:text-sky-400 font-bold border-b-2 border-sky-600 dark:border-sky-400'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Lớp trợ giảng
        </button>
        <button
          onClick={() => setActiveSubTab('textbooks')}
          className={`relative pb-3 transition-colors ${
            activeSubTab === 'textbooks'
              ? 'text-sky-600 dark:text-sky-400 font-bold border-b-2 border-sky-600 dark:border-sky-400'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Sách giáo trình
        </button>
        {user?.role === 'AD' && (
          <button
            onClick={() => setActiveSubTab('manage')}
            className={`relative pb-3 transition-colors ${
              activeSubTab === 'manage'
                ? 'text-sky-600 dark:text-sky-400 font-bold border-b-2 border-sky-600 dark:border-sky-400'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Quản lý lịch
          </button>
        )}
      </div>

      {/* Subtab: Lớp trợ giảng / Sách giáo trình placeholder */}
      {scheduleError && (
        <ErrorState message={(scheduleError as Error).message} onRetry={() => refetch()} />
      )}

      {activeSubTab === 'manage' ? (
        <ScheduleAdmin />
      ) : activeSubTab !== 'schedule' ? (
        <div className="p-12 text-center rounded-2xl border bg-card/60 space-y-3">
          <Layers className="h-10 w-10 text-muted-foreground/40 mx-auto" />
          <h3 className="font-bold text-base text-foreground">
            {activeSubTab === 'teaching_assistants' ? 'Danh sách Lớp trợ giảng' : 'Tài liệu & Sách giáo trình'}
          </h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Học kỳ hiện tại chưa có thông tin bổ sung cho mục này. Vui lòng quay lại tab Thời khoá biểu.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setActiveSubTab('schedule')}
            className="rounded-xl mt-2 text-xs"
          >
            Quay lại Thời khoá biểu
          </Button>
        </div>
      ) : (
        <>
          {/* Subheader Controls: Radio (Lịch / Chi tiết) & Dropdown */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            {/* Radio View Mode Selector */}
            <div className="flex items-center gap-6 text-sm font-medium">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="schedule_view_mode"
                  checked={viewMode === 'calendar'}
                  onChange={() => setViewMode('calendar')}
                  className="w-4 h-4 text-sky-600 focus:ring-sky-500 accent-sky-600"
                />
                <span className={viewMode === 'calendar' ? 'font-bold text-foreground' : 'text-muted-foreground'}>
                  Lịch
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="schedule_view_mode"
                  checked={viewMode === 'detail'}
                  onChange={() => setViewMode('detail')}
                  className="w-4 h-4 text-sky-600 focus:ring-sky-500 accent-sky-600"
                />
                <span className={viewMode === 'detail' ? 'font-bold text-foreground' : 'text-muted-foreground'}>
                  Chi tiết
                </span>
              </label>
            </div>

            {/* Right Buttons: Hôm nay & Dropdown Lịch tháng */}
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={handleToday}
                className="rounded-full px-4 h-8 text-xs font-semibold text-sky-700 dark:text-sky-300 border-sky-300 dark:border-sky-800 hover:bg-sky-50 dark:hover:bg-sky-950/40"
              >
                Hôm nay
              </Button>

              <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg border bg-card text-xs font-medium text-foreground">
                <CalendarDays className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                <span>Lịch tháng</span>
              </div>
            </div>
          </div>

          {/* VIEW MODE 1: LỊCH (CALENDAR 2-COLUMN VIEW - CHUẨN HUST QLĐT) */}
          {viewMode === 'calendar' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column (5 cols): Monthly Interactive Calendar */}
              <div className="lg:col-span-5 rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-6">
                {/* Calendar Header with arrows & month name */}
                <div className="flex items-center justify-between">
                  <button
                    onClick={handlePrevMonth}
                    className="w-8 h-8 rounded-full border border-border/80 hover:border-sky-600 flex items-center justify-center text-muted-foreground hover:text-sky-600 transition-colors"
                    aria-label="Tháng trước"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <h3 className="text-base font-bold tracking-tight text-foreground">
                    Tháng {currentMonth + 1}, {currentYear}
                  </h3>

                  <button
                    onClick={handleNextMonth}
                    className="w-8 h-8 rounded-full border border-border/80 hover:border-sky-600 flex items-center justify-center text-muted-foreground hover:text-sky-600 transition-colors"
                    aria-label="Tháng sau"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                {/* Day of Week Headers: T2, T3, T4, T5, T6, T7, CN */}
                <div className="grid grid-cols-7 text-center text-xs font-semibold text-muted-foreground">
                  {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (
                    <div key={d} className="py-1">
                      {d}
                    </div>
                  ))}
                </div>

                {/* Calendar Days Matrix */}
                <div className="grid grid-cols-7 gap-y-2 text-center text-sm">
                  {calendarDays.map((cell, idx) => {
                    const daySessions = sessionsOn(sessions, semesters, formatDateStr(cell.date))
                    const dayActs = getActivitiesForDate(cell.date)
                    const hasClass = daySessions.length > 0
                    const hasActivity = dayActs.length > 0
                    const selected = isSelected(cell.date)
                    const today = isToday(cell.date)

                    return (
                      <div
                        key={idx}
                        onClick={() => setSelectedDate(cell.date)}
                        className="flex flex-col items-center justify-center cursor-pointer group py-1"
                      >
                        {/* Day Number Circle */}
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs transition-all ${
                            selected
                              ? 'bg-sky-600 text-white font-bold shadow-md shadow-sky-600/30'
                              : today
                              ? 'border-2 border-sky-600 text-sky-700 dark:text-sky-300 font-bold'
                              : cell.isCurrentMonth
                              ? 'text-foreground hover:bg-muted/80 font-medium'
                              : 'text-muted-foreground/40 font-normal'
                          }`}
                        >
                          {cell.dayNumber}
                        </div>

                        {/* Dot indicators: Yellow for class, Purple/Red for Extracurricular */}
                        <div className="h-2 flex items-center justify-center gap-0.5 mt-0.5">
                          {hasClass && (
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                selected ? 'bg-amber-400' : 'bg-amber-500'
                              }`}
                              title={`${daySessions.length} buổi học`}
                            />
                          )}
                          {hasActivity && (
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                selected ? 'bg-cyan-200' : 'bg-cyan-500 dark:bg-cyan-400'
                              }`}
                              title={`${dayActs.length} hoạt động ngoại khóa`}
                            />
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Legend caption */}
                <div className="pt-4 border-t border-border/60 flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
                    <span>Lịch học</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-cyan-500 dark:bg-cyan-400 inline-block" />
                    <span>Sự kiện ngoại khóa</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded-full bg-sky-600 inline-block" />
                    <span>Đang chọn</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded-full border border-sky-600 inline-block" />
                    <span>Hôm nay</span>
                  </div>
                </div>
              </div>

              {/* Right Column (7 cols): Thông tin chi tiết (HUST Style) */}
              <div className="lg:col-span-7 rounded-2xl bg-slate-50/80 dark:bg-card/70 border border-border/70 p-6 sm:p-8 space-y-6 min-h-[440px]">
                {/* Section Header */}
                <div className="text-center pb-2 border-b border-border/50">
                  <h3 className="text-lg font-bold text-foreground">
                    Thông tin chi tiết
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {dayName(dayOfIso(selectedDateStr))}, ngày {selectedDate.getDate()} tháng {selectedDate.getMonth() + 1}, {selectedDate.getFullYear()}
                    {selectedSemester && ` · Tuần ${weekOf(selectedSemester, selectedDateStr)}, học kỳ ${selectedSemester.hocKy}`}
                  </p>
                </div>

                {/* 1. Course List on Selected Day */}
                {selectedDaySessions.length === 0 && selectedDayActivities.length === 0 ? (
                  <div className="py-16 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-muted/60 flex items-center justify-center mx-auto text-muted-foreground/60">
                      <BookOpen className="h-6 w-6" />
                    </div>
                    <div className="space-y-1">
                      <p className="font-semibold text-sm text-foreground">
                        Không có lịch học hoặc sự kiện trong ngày này
                      </p>
                      <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                        Bạn có thể dành thời gian để tự học, ôn bài hoặc hoàn thành các bài tập và deadline sắp tới.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Academic classes */}
                    {selectedDaySessions.map((s) => (
                      <div
                        key={s.malichhoc}
                        className="rounded-2xl border border-border/80 bg-background/90 p-5 shadow-xs transition-all hover:border-sky-500/40"
                      >
                        <div className="grid grid-cols-12 gap-4">
                          {/* Left: Time axis */}
                          <div className="col-span-3 sm:col-span-2 flex flex-col justify-between text-xs font-semibold text-muted-foreground border-r pr-3">
                            <span className="text-foreground font-bold">{s.gioBatDau}</span>
                            <div className="w-px h-6 bg-border mx-auto my-1" />
                            <span>{s.gioKetThuc}</span>
                          </div>

                          {/* Right: Course details */}
                          <div className="col-span-9 sm:col-span-10 space-y-2">
                            <h4 className="font-bold text-sm sm:text-base text-sky-700 dark:text-sky-400 leading-snug">
                              {s.mahp} - {s.tenHocPhan}
                            </h4>

                            <div className="space-y-1 text-xs text-muted-foreground">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-foreground">Thời gian:</span>
                                <span>
                                  {dayName(s.ngayTrongTuan)}, tiết {s.tietBatDau}-{s.tietKetThuc}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-foreground">Địa điểm:</span>
                                <span className="font-semibold text-foreground px-1.5 py-0.5 rounded bg-muted/60">
                                  {placeLabel(s)}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-foreground">Lớp:</span>
                                <span>
                                  {s.malop} {classTypeLabel(s.loai) && `(${classTypeLabel(s.loai)})`}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-foreground">Giảng viên:</span>
                                <span className="font-medium">{s.giangVien.join(', ') || 'Chưa phân công'}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}

                    {/* Extracurricular activities on this date */}
                    {selectedDayActivities.length > 0 && (
                      <div className="pt-2 space-y-3">
                        <div className="flex items-center gap-2 text-xs font-bold text-cyan-700 dark:text-cyan-400">
                          <Flame className="h-4 w-4" />
                          <span>Hoạt động ngoại khóa & Săn ĐRL trong ngày ({selectedDayActivities.length})</span>
                          <InDevelopmentBadge />
                        </div>

                        {selectedDayActivities.map((act) => (
                          <div
                            key={act.id}
                            className="p-4 rounded-xl border border-cyan-500/30 bg-cyan-500/5 flex items-center justify-between gap-3"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-sm text-foreground">{act.title}</span>
                                <Badge className="bg-sky-600 text-white text-[10px] font-bold">
                                  +{act.drlPoints} ĐRL
                                </Badge>
                              </div>
                              <p className="text-xs text-muted-foreground">
                                {act.time} • {act.location} • Tổ chức: {act.organizer}
                              </p>
                            </div>

                            <Button
                              size="sm"
                              variant={act.registered ? 'secondary' : 'default'}
                              onClick={() => toggleActivityMutation.mutate(act.id)}
                              className={`rounded-lg text-xs font-semibold h-8 shrink-0 ${
                                act.registered
                                  ? 'border border-emerald-500/40 text-emerald-600'
                                  : 'bg-sky-600 hover:bg-sky-700 text-white'
                              }`}
                            >
                              {act.registered ? '✓ Đã lưu lịch' : 'Đăng ký'}
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Deadlines notice if any */}
                {selectedDayAssignments.length > 0 && (
                  <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/5 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-400">
                      <Clock className="h-4 w-4" />
                      <span>Hạn nộp bài tập trong ngày ({selectedDayAssignments.length})</span>
                    </div>
                    {selectedDayAssignments.map((a) => (
                      <div key={a.id} className="text-xs flex items-center justify-between text-muted-foreground">
                        <span className="font-medium text-foreground">• {a.title}</span>
                        <Badge variant="outline" className="text-[10px] border-amber-400 text-amber-600">
                          Hạn chót
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* VIEW MODE 2: CHI TIẾT (FULL TABLE VIEW) */
            <div className="rounded-2xl border border-border/80 bg-card overflow-hidden shadow-xs">
              <div className="p-4 sm:p-5 border-b bg-muted/20 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-sm text-foreground">Toàn Bộ Buổi Học Trong Học Kỳ</h3>
                  <p className="text-xs text-muted-foreground">Thời gian, địa điểm và các tuần học</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Học kỳ"
                    className="h-8 rounded-lg border border-input bg-background px-2 text-xs"
                    value={listSemester}
                    onChange={(e) => setPickedSemester(e.target.value)}
                  >
                    {semesterCodes.map((code) => (
                      <option key={code} value={code}>
                        Học kỳ {code}
                      </option>
                    ))}
                  </select>
                  <Badge variant="secondary" className="text-xs font-semibold">
                    {listSessions.length} buổi
                  </Badge>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b bg-muted/15 text-xs font-semibold text-muted-foreground">
                      <th className="py-3 px-4">Học Phần</th>
                      <th className="py-3 px-4">Lớp</th>
                      <th className="py-3 px-4">Thứ</th>
                      <th className="py-3 px-4">Tiết / Giờ</th>
                      <th className="py-3 px-4">Phòng Học</th>
                      <th className="py-3 px-4">Tuần</th>
                      <th className="py-3 px-4">Giảng Viên</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {listSessions.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 px-4 text-center text-muted-foreground">
                          Chưa có lịch học trong học kỳ này
                        </td>
                      </tr>
                    )}
                    {listSessions.map((s) => (
                      <tr key={s.malichhoc} className="hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-4">
                          <span className="font-bold text-sky-700 dark:text-sky-400 font-mono">{s.mahp}</span>
                          <div className="font-semibold text-foreground">{s.tenHocPhan}</div>
                        </td>
                        <td className="py-3 px-4">
                          {s.malop}
                          <div className="text-[11px] text-muted-foreground">{classTypeLabel(s.loai)}</div>
                        </td>
                        <td className="py-3 px-4 font-medium text-foreground">{dayName(s.ngayTrongTuan)}</td>
                        <td className="py-3 px-4 font-mono">
                          {s.tietBatDau}-{s.tietKetThuc}
                          <div className="text-[11px] text-muted-foreground">
                            {s.gioBatDau} - {s.gioKetThuc}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-semibold text-foreground px-2 py-0.5 rounded bg-muted/60">
                            {placeLabel(s)}
                          </span>
                        </td>
                        <td className="py-3 px-4">{formatWeeks(s.tuanHoc)}</td>
                        <td className="py-3 px-4 text-blue-600 dark:text-blue-400 font-medium">
                          {s.giangVien.join(', ') || 'Chưa phân công'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. TÍCH HỢP SỰ KIỆN NGOẠI KHÓA & HOẠT ĐỘNG RÈN LUYỆN BÊN DƯỚI THỜI KHÓA BIỂU */}
          <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Flame className="h-5 w-5 text-sky-600 dark:text-sky-400" />
                  <h3 className="text-lg font-bold text-foreground">
                    Sự Kiện Ngoại Khóa & Hoạt Động Rèn Luyện Sắp Tới
                  </h3>
                  <InDevelopmentBadge />
                </div>
                <p className="text-xs text-muted-foreground">
                  Đối chiếu lịch học để đăng ký tham gia săn Điểm Rèn Luyện (ĐRL) không bị trùng ca học
                </p>
              </div>

              {onNavigateActivities && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onNavigateActivities}
                  className="rounded-xl text-xs font-semibold gap-1.5 self-start sm:self-auto border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40"
                >
                  <span>Mở Trang Hoạt Động & Săn ĐRL</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>

            {/* Activities Preview Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {activities.slice(0, 3).map((act) => (
                <div
                  key={act.id}
                  className="p-4 rounded-xl border border-border/70 bg-muted/20 hover:bg-card hover:border-sky-500/40 transition-all space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/20">
                        +{act.drlPoints} ĐRL
                      </span>
                      <span className="text-[11px] text-muted-foreground font-medium">
                        {act.registeredCount} SV đã đăng ký
                      </span>
                    </div>

                    <h4 className="font-bold text-sm text-foreground line-clamp-2">
                      {act.title}
                    </h4>

                    <div className="space-y-1 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                        <span>
                          {new Date(act.date).toLocaleDateString('vi-VN', {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'numeric',
                          })}
                          {' • '}{act.time}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-muted-foreground/70" />
                        <span className="truncate">{act.location}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border/50 flex items-center justify-between">
                    <Button
                      variant={act.registered ? 'secondary' : 'default'}
                      size="sm"
                      disabled={toggleActivityMutation.isPending}
                      onClick={() => toggleActivityMutation.mutate(act.id)}
                      className={`w-full rounded-lg text-xs font-semibold h-8 transition-colors ${
                        act.registered
                          ? 'border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600'
                          : 'bg-sky-600 hover:bg-sky-700 text-white'
                      }`}
                      title={act.registered ? 'Bấm để hủy đăng ký' : 'Bấm để đăng ký tham gia'}
                    >
                      {act.registered ? '✓ Đã lưu (Hủy)' : 'Đăng ký tham gia'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
