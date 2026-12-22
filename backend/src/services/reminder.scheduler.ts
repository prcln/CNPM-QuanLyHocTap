import { notificationRepository } from "../repositories/notification.repository.js";
import { studentRepository } from "../repositories/student.repository.js";
import { activityRepository } from "../repositories/activity.repository.js";
import { assignmentService } from "./assignment.service.js";
import {
  DEFAULT_TIMEZONE,
  formatDeadlineInTimezone,
  parseDeadlineInput,
} from "../shared/deadline.js";

function parseActivityStart(dateStr: string, timeStr: string): Date | null {
  const hhmm = /(\d{1,2}):(\d{2})/.exec(timeStr || "");
  const h = hhmm ? hhmm[1].padStart(2, "0") : "08";
  const m = hhmm ? hhmm[2] : "00";
  return parseDeadlineInput(`${dateStr}T${h}:${m}`, DEFAULT_TIMEZONE);
}

/**
 * Quét và tạo thông báo nhắc việc cho một sinh viên tại thời điểm `now`.
 * Idempotent nhờ `UNIQUE(matk, dedupe_key)`. Khóa chứa mốc hạn/giờ bắt đầu (epoch ms), nên dời hạn
 * thì sinh khóa mới và nhắc lại theo hạn mới; không đổi hạn thì không gửi trùng.
 */
export async function sweepStudentReminders(
  matk: number,
  masv: number,
  now: Date = new Date(),
): Promise<number> {
  const settings = await notificationRepository.getSettings(matk);
  if (!settings.remindersEnabled) return 0;

  const sortedAscLeads = [...settings.leadHours]
    .filter((h) => Number.isInteger(h) && h > 0)
    .sort((a, b) => a - b);

  const nowMs = now.getTime();
  let createdCount = 0;

  // 1. Nhắc hạn bài tập (FR-09: bỏ qua bài đã xóa mềm hoặc đã completed)
  const assignments = await assignmentService.listForStudent({ matk, masv }, {}, nowMs);
  for (const item of assignments) {
    if (item.status === "completed" || !item.deadline) continue;
    const dueMs = new Date(item.deadline).getTime();
    if (Number.isNaN(dueMs)) continue;

    const diffHours = (dueMs - nowMs) / 3600000;
    const formattedDue = formatDeadlineInTimezone(item.deadline, settings.timezone);
    const coursePrefix = item.mahp ? `[${item.mahp}] ` : "";

    if (diffHours < 0) {
      if (!settings.remindOverdue) continue;
      const inserted = await notificationRepository.createIfNotExists({
        matk,
        loai: "deadline_overdue",
        tieuDe: `Quá hạn nộp: ${item.title}`,
        noiDung: `${coursePrefix}Bài tập đã quá hạn nộp (${formattedDue} • ${settings.timezone}).`,
        mabt: item.mabt,
        dedupeKey: `bt:${item.mabt}:${dueMs}:overdue`,
      });
      if (inserted) createdCount++;
    } else if (sortedAscLeads.length > 0) {
      const matchedLead = sortedAscLeads.find((lead) => diffHours <= lead);
      if (matchedLead !== undefined) {
        const inserted = await notificationRepository.createIfNotExists({
          matk,
          loai: "deadline_upcoming",
          tieuDe: `Sắp đến hạn (${matchedLead}h): ${item.title}`,
          noiDung: `${coursePrefix}Hạn nộp lúc ${formattedDue} (${settings.timezone}).`,
          mabt: item.mabt,
          dedupeKey: `bt:${item.mabt}:${dueMs}:${matchedLead}h`,
        });
        if (inserted) createdCount++;
      }
    }
  }

  // 2. Nhắc hoạt động ngoại khóa đã đăng ký sắp diễn ra (một phần FR-10 / US24)
  if (settings.remindActivities && sortedAscLeads.length > 0) {
    const [events, participation] = await Promise.all([
      activityRepository.listEvents(),
      activityRepository.listParticipation(masv),
    ]);

    for (const event of events) {
      if (participation.get(event.id) !== "registered") continue;
      const startAt = parseActivityStart(event.date, event.time);
      if (!startAt) continue;

      const diffHours = (startAt.getTime() - nowMs) / 3600000;
      if (diffHours < 0) continue;

      const matchedLead = sortedAscLeads.find((lead) => diffHours <= lead);
      if (matchedLead !== undefined) {
        const formattedStart = formatDeadlineInTimezone(startAt, settings.timezone);
        const inserted = await notificationRepository.createIfNotExists({
          matk,
          loai: "activity_upcoming",
          tieuDe: `Hoạt động sắp diễn ra: ${event.title}`,
          noiDung: `Diễn ra lúc ${formattedStart} (${settings.timezone}) tại ${event.location}.`,
          mahd: event.id,
          dedupeKey: `hd:${event.id}:${startAt.getTime()}:${matchedLead}h`,
        });
        if (inserted) createdCount++;
      }
    }
  }

  return createdCount;
}

const SWEEP_PAGE_SIZE = 200;

/** Quét toàn bộ sinh viên theo từng trang (thứ tự masv ổn định), không giới hạn số lượng. */
export async function runReminderSweep(now: Date = new Date()): Promise<number> {
  let totalCreated = 0;
  for (let offset = 0; ; offset += SWEEP_PAGE_SIZE) {
    const { items: students } = await studentRepository.findAll({ limit: SWEEP_PAGE_SIZE, offset });
    for (const s of students) {
      try {
        totalCreated += await sweepStudentReminders(s.matk, s.masv, now);
      } catch {
        // Cô lập lỗi từng tài khoản để không dừng vòng quét chung
      }
    }
    if (students.length < SWEEP_PAGE_SIZE) break;
  }
  return totalCreated;
}

let schedulerTimer: NodeJS.Timeout | null = null;

export function startReminderScheduler(intervalMs = 60_000): NodeJS.Timeout {
  if (schedulerTimer) return schedulerTimer;
  runReminderSweep().catch(() => {});
  schedulerTimer = setInterval(() => {
    runReminderSweep().catch(() => {});
  }, intervalMs);
  schedulerTimer.unref();
  return schedulerTimer;
}

export function stopReminderScheduler(): void {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
  }
}
