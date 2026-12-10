import {
  DEFAULT_REMINDER_LEAD_HOURS,
  DEFAULT_TIMEZONE,
  SUPPORTED_TIMEZONES,
  evaluateDeadlineState,
  formatDeadlineInTimezone,
  isValidTimezone,
  parseDeadlineInput,
  resolveTimezone,
  toDatetimeLocalInTimezone,
  type AssignmentPriorityLevel,
  type AssignmentProgressStatus,
  type DeadlineEvaluation,
} from '../../../backend/src/shared/deadline'

export {
  DEFAULT_REMINDER_LEAD_HOURS,
  DEFAULT_TIMEZONE,
  SUPPORTED_TIMEZONES,
  evaluateDeadlineState,
  formatDeadlineInTimezone,
  isValidTimezone,
  parseDeadlineInput,
  resolveTimezone,
  toDatetimeLocalInTimezone,
  type AssignmentPriorityLevel,
  type AssignmentProgressStatus,
  type DeadlineEvaluation,
}

export interface DeadlineBadgeInfo {
  label: string
  isUrgent: boolean
  isOverdue: boolean
  colorClass: string
}

export function getDeadlineBadgeInfo(
  dueDateStr: string | null | undefined,
  status: AssignmentProgressStatus,
  nowMs: number = Date.now(),
): DeadlineBadgeInfo {
  if (status === 'completed') {
    return {
      label: 'Đã hoàn thành',
      isUrgent: false,
      isOverdue: false,
      colorClass: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
    }
  }
  if (!dueDateStr) {
    return {
      label: 'Không giới hạn',
      isUrgent: false,
      isOverdue: false,
      colorClass: 'text-muted-foreground bg-muted border-border',
    }
  }

  const state = evaluateDeadlineState(dueDateStr, status, nowMs)
  const hours = state.remainingHours ?? 0
  const days = state.remainingDays ?? 0

  if (state.isOverdue) {
    const overdueHours = Math.abs(hours)
    const overdueDays = Math.max(1, Math.ceil(overdueHours / 24))
    return {
      label: overdueHours < 24 ? `Quá hạn ${Math.max(1, overdueHours)}h` : `Quá hạn ${overdueDays} ngày`,
      isUrgent: true,
      isOverdue: true,
      colorClass: 'text-destructive bg-destructive/10 border-destructive/30',
    }
  }
  if (hours <= 24) {
    return {
      label: `Còn ${Math.max(0, hours)}h`,
      isUrgent: true,
      isOverdue: false,
      colorClass: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/30',
    }
  }
  if (state.isUrgent) {
    return {
      label: `Còn ${days} ngày`,
      isUrgent: true,
      isOverdue: false,
      colorClass: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/30',
    }
  }
  return {
    label: `Còn ${days} ngày`,
    isUrgent: false,
    isOverdue: false,
    colorClass: 'text-muted-foreground bg-muted border-border',
  }
}
