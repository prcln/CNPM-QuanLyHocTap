import { assignmentRepository } from "../repositories/assignment.repository.js";
import { activityRepository } from "../repositories/activity.repository.js";
import { studentRepository } from "../repositories/student.repository.js";

export interface ReminderNotification {
  recipientId: number;
  title: string;
  message: string;
  milestone: string;
  targetId: string | number;
  timestamp: string;
}

export class ReminderScheduler {
  // In-memory or stateful deduplication set tracking sent reminders
  // Key format: assignment:<mabt>:<deadlineIso>:<milestone> or activity:<id>:<time>:<milestone>
  private sentReminders = new Set<string>();

  /**
   * Reset sent reminders cache (useful for testing)
   */
  public clearCache() {
    this.sentReminders.clear();
  }

  public getSentCount() {
    return this.sentReminders.size;
  }

  /**
   * Run reminder sweep across all students with stable batch pagination (>500 students support)
   */
  async runReminderSweep(batchSize = 100, now: Date = new Date()): Promise<ReminderNotification[]> {
    const notifications: ReminderNotification[] = [];
    let offset = 0;
    let hasMore = true;

    // 1. Fetch active assignments and activities
    const assignments = await assignmentRepository.getAll();
    const activities = await activityRepository.listEvents();

    while (hasMore) {
      // Fetch students with stable pagination (ordered by masv ascending)
      const { items: students, total } = await studentRepository.findAll({ limit: batchSize, offset });
      if (!students || students.length === 0) {
        break;
      }

      for (const student of students) {
        // Check assignments for this student's classes or generally assigned
        for (const assignment of assignments) {
          if (!assignment.deadline) continue;
          const deadlineDate = new Date(assignment.deadline);
          const diffMs = deadlineDate.getTime() - now.getTime();
          const diffHours = diffMs / (1000 * 60 * 60);

          // Milestones: e.g. "24h" before, "expired"
          let milestone = "";
          if (diffHours > 0 && diffHours <= 24) {
            milestone = "24h_before";
          } else if (diffHours <= 0) {
            milestone = "overdue";
          }

          if (milestone) {
            // Include deadline ISO in deduplication key so rescheduling creates a new key
            const dedupKey = `assignment:${assignment.mabt}:${deadlineDate.toISOString()}:${milestone}:student:${student.masv}`;
            if (!this.sentReminders.has(dedupKey)) {
              this.sentReminders.add(dedupKey);
              notifications.push({
                recipientId: student.masv,
                title: `Nhắc nhở bài tập: ${assignment.loai || "Bài tập"}`,
                message: milestone === "overdue" ? `Bài tập đã quá hạn nộp!` : `Bài tập sắp đến hạn trong vòng 24 giờ.`,
                milestone,
                targetId: assignment.mabt,
                timestamp: now.toISOString(),
              });
            }
          }
        }

        // Check extracurricular activities
        for (const activity of activities) {
          if (!activity.date) continue;
          // activity.date is YYYY-MM-DD, combine with time if available
          const activityDateTime = new Date(`${activity.date}T00:00:00Z`);
          const diffMs = activityDateTime.getTime() - now.getTime();
          const diffHours = diffMs / (1000 * 60 * 60);

          let milestone = "";
          if (diffHours > 0 && diffHours <= 24) {
            milestone = "activity_24h";
          }

          if (milestone) {
            const dedupKey = `activity:${activity.id}:${activity.date}:${milestone}:student:${student.masv}`;
            if (!this.sentReminders.has(dedupKey)) {
              this.sentReminders.add(dedupKey);
              notifications.push({
                recipientId: student.masv,
                title: `Nhắc nhở hoạt động: ${activity.title}`,
                message: `Hoạt động ngoại khóa diễn ra vào ngày ${activity.date}.`,
                milestone,
                targetId: activity.id,
                timestamp: now.toISOString(),
              });
            }
          }
        }
      }

      offset += batchSize;
      if (offset >= total || students.length < batchSize) {
        hasMore = false;
      }
    }

    return notifications;
  }
}

export const reminderScheduler = new ReminderScheduler();
