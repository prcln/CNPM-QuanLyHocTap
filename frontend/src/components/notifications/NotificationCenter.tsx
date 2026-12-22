import React, { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  Bell,
  BellOff,
  Calendar,
  CheckCheck,
  Clock,
  Flame,
  Globe2,
  Settings2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/shared'
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useReminderSettings,
  useUpdateReminderSettings,
} from '@/hooks/useNotifications'
import {
  DEFAULT_TIMEZONE,
  SUPPORTED_TIMEZONES,
  formatDeadlineInTimezone,
} from '@/lib/deadline.utils'
import type { AppNotification } from '@/types/student'
import type { PortalTab } from '@/components/portal/Sidebar'

interface NotificationCenterProps {
  enabled?: boolean
  onNavigateTab?: (tab: PortalTab) => void
}

const LEAD_PRESETS = [72, 48, 24, 6, 3, 1]

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  enabled = true,
  onNavigateTab,
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [panel, setPanel] = useState<'inbox' | 'settings'>('inbox')
  const containerRef = useRef<HTMLDivElement>(null)
  const { toast } = useToast()

  const { data: notifData, isLoading, error, refetch } = useNotifications(enabled)
  const { data: settings } = useReminderSettings(enabled)
  const markReadMutation = useMarkNotificationRead()
  const markAllReadMutation = useMarkAllNotificationsRead()
  const updateSettingsMutation = useUpdateReminderSettings()

  useEffect(() => {
    if (!isOpen) return
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [isOpen])

  const unreadCount = notifData?.unreadCount ?? 0
  const items = notifData?.items ?? []
  const activeTimezone = settings?.timezone ?? DEFAULT_TIMEZONE
  const remindersEnabled = settings?.remindersEnabled ?? true
  const leadHours = settings?.leadHours ?? [72, 24, 3]

  const handleClickItem = (item: AppNotification) => {
    if (!item.daDoc) {
      markReadMutation.mutate(item.matb)
    }
    setIsOpen(false)
    if (onNavigateTab) {
      onNavigateTab(item.loai === 'activity_upcoming' ? 'activities' : 'assignments')
    }
  }

  const handleToggleLeadHour = (hour: number) => {
    const exists = leadHours.includes(hour)
    const next = exists ? leadHours.filter((h) => h !== hour) : [...leadHours, hour]
    if (next.length === 0) {
      toast.warning('Cần chọn ít nhất 1 mốc thời gian nhắc trước hạn.')
      return
    }
    updateSettingsMutation.mutate(
      { leadHours: next },
      {
        onError: (err) => toast.error(err.message || 'Không thể lưu mốc nhắc việc.'),
      },
    )
  }

  const renderIcon = (kind: AppNotification['loai']) => {
    if (kind === 'deadline_overdue') {
      return <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
    }
    if (kind === 'activity_upcoming') {
      return <Flame className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
    }
    return <Clock className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
  }

  return (
    <div className="relative" ref={containerRef}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative h-9 w-9 sm:h-10 sm:w-10 rounded-full border border-border/70 hover:bg-accent cursor-pointer"
        aria-label="Thông báo & Nhắc hạn"
        title="Thông báo & Cài đặt nhắc việc"
      >
        {remindersEnabled ? (
          <Bell className="h-4 w-4 text-foreground" />
        ) : (
          <BellOff className="h-4 w-4 text-muted-foreground" />
        )}
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </Button>

      {isOpen && (
        <div className="absolute right-0 mt-2.5 w-[340px] sm:w-[390px] rounded-2xl border border-border/80 bg-popover/95 text-popover-foreground backdrop-blur-xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Header tabs */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border/60 bg-muted/30">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPanel('inbox')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  panel === 'inbox'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Thông báo {unreadCount > 0 ? `(${unreadCount})` : ''}
              </button>
              <button
                type="button"
                onClick={() => setPanel('settings')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  panel === 'settings'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Settings2 className="h-3.5 w-3.5" />
                <span>Nhắc việc & Múi giờ</span>
              </button>
            </div>

            {panel === 'inbox' && unreadCount > 0 && (
              <button
                type="button"
                onClick={() =>
                  markAllReadMutation.mutate(undefined, {
                    onError: (err) => toast.error(err.message || 'Không thể đánh dấu đã đọc.'),
                  })
                }
                disabled={markAllReadMutation.isPending}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Đọc hết</span>
              </button>
            )}
          </div>

          {panel === 'inbox' ? (
            <div className="max-h-[380px] overflow-y-auto divide-y divide-border/50">
              {error ? (
                <div className="p-4 text-center space-y-2">
                  <p className="text-xs font-semibold text-destructive">
                    {error.message || 'Không thể tải thông báo từ máy chủ.'}
                  </p>
                  <Button size="xs" variant="outline" onClick={() => refetch()}>
                    Thử lại
                  </Button>
                </div>
              ) : isLoading ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  Đang tải thông báo nhắc việc...
                </div>
              ) : items.length === 0 ? (
                <div className="p-6 text-center space-y-1.5">
                  <Calendar className="h-7 w-7 mx-auto text-muted-foreground/60" />
                  <p className="text-xs font-semibold text-foreground">
                    {remindersEnabled ? 'Chưa có thông báo nhắc hạn mới' : 'Bạn đang tắt thông báo nhắc việc'}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Múi giờ hiện tại: {activeTimezone}
                  </p>
                </div>
              ) : (
                items.map((item) => (
                  <button
                    key={item.matb}
                    type="button"
                    onClick={() => handleClickItem(item)}
                    className={`w-full text-left px-4 py-3 hover:bg-accent/60 transition-colors flex items-start gap-3 cursor-pointer ${
                      !item.daDoc ? 'bg-primary/5' : 'opacity-80'
                    }`}
                  >
                    {renderIcon(item.loai)}
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-xs leading-snug ${!item.daDoc ? 'font-bold text-foreground' : 'font-medium text-foreground/90'}`}>
                          {item.tieuDe}
                        </p>
                        {!item.daDoc && (
                          <span className="h-2 w-2 rounded-full bg-primary shrink-0 mt-1" />
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        {item.noiDung}
                      </p>
                      <p className="text-[10px] text-muted-foreground/80 font-mono">
                        {formatDeadlineInTimezone(item.createdAt, activeTimezone)}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          ) : (
            <div className="p-4 space-y-4 text-xs">
              {/* Toggle reminders on/off */}
              <div className="flex items-center justify-between gap-3 rounded-xl border p-3 bg-muted/20">
                <div>
                  <p className="font-semibold text-foreground">Bật thông báo nhắc việc</p>
                  <p className="text-[11px] text-muted-foreground">
                    Tự động cảnh báo trước hạn nộp và không gửi trùng
                  </p>
                </div>
                <input
                  type="checkbox"
                  aria-label="Bật thông báo nhắc việc"
                  checked={remindersEnabled}
                  onChange={(e) =>
                    updateSettingsMutation.mutate(
                      { remindersEnabled: e.target.checked },
                      {
                        onSuccess: () =>
                          toast.info(
                            e.target.checked ? 'Đã bật nhắc việc tự động.' : 'Đã tắt nhắc việc tự động.',
                          ),
                        onError: (err) => toast.error(err.message || 'Cập nhật thất bại.'),
                      },
                    )
                  }
                  className="h-4 w-4 accent-primary cursor-pointer"
                />
              </div>

              {/* Lead hours */}
              <div className="space-y-2">
                <span className="font-semibold text-foreground block">
                  Mốc nhắc trước hạn (giờ):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {LEAD_PRESETS.map((hour) => {
                    const active = leadHours.includes(hour)
                    return (
                      <Badge
                        key={hour}
                        variant={active ? 'default' : 'outline'}
                        onClick={() => handleToggleLeadHour(hour)}
                        className="cursor-pointer font-mono text-[11px] px-2.5 py-0.5"
                      >
                        Trước {hour}h
                      </Badge>
                    )
                  })}
                </div>
              </div>

              {/* Overdue & Activity toggles */}
              <div className="space-y-2 rounded-xl border p-3 bg-card">
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="text-foreground">Báo khi bài tập quá hạn (FR-09)</span>
                  <input
                    type="checkbox"
                    checked={settings?.remindOverdue ?? true}
                    onChange={(e) =>
                      updateSettingsMutation.mutate({ remindOverdue: e.target.checked })
                    }
                    className="h-4 w-4 accent-primary cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-2 cursor-pointer pt-1.5 border-t border-border/50">
                  <span className="text-foreground">Nhắc hoạt động ngoại khóa đã đăng ký (FR-10)</span>
                  <input
                    type="checkbox"
                    checked={settings?.remindActivities ?? true}
                    onChange={(e) =>
                      updateSettingsMutation.mutate({ remindActivities: e.target.checked })
                    }
                    className="h-4 w-4 accent-primary cursor-pointer"
                  />
                </label>
              </div>

              {/* Timezone selector */}
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground flex items-center gap-1.5">
                  <Globe2 className="h-3.5 w-3.5 text-primary" />
                  <span>Múi giờ hiển thị & nhập Deadline</span>
                </label>
                <select
                  aria-label="Múi giờ hiển thị Deadline"
                  value={activeTimezone}
                  onChange={(e) =>
                    updateSettingsMutation.mutate(
                      { timezone: e.target.value },
                      {
                        onSuccess: (saved) =>
                          toast.success(`Đã chuyển múi giờ sang ${saved.timezone}.`),
                        onError: (err) => toast.error(err.message || 'Đổi múi giờ thất bại.'),
                      },
                    )
                  }
                  className="w-full rounded-lg border bg-background px-2.5 py-2 text-xs shadow-xs"
                >
                  {SUPPORTED_TIMEZONES.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label} — {tz.value}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
