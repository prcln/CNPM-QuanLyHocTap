import { notificationRepository, ReminderSettings } from "../repositories/notification.repository.js";
import { studentRepository } from "../repositories/student.repository.js";
import { sweepStudentReminders } from "./reminder.scheduler.js";
import { isValidTimezone } from "../shared/deadline.js";
import { AppError } from "../utils/response.utils.js";

export class NotificationService {
  private async requireStudent(matk: number) {
    const profile = await studentRepository.findByMatk(matk);
    if (!profile) throw new AppError("Không tìm thấy hồ sơ sinh viên", 404);
    return profile;
  }

  async listMyNotifications(matk: number, options: { unreadOnly?: boolean; limit?: number } = {}) {
    const student = await this.requireStudent(matk);
    await sweepStudentReminders(matk, student.masv);
    return notificationRepository.listNotifications(matk, options);
  }

  async markRead(matk: number, matbRaw: unknown) {
    await this.requireStudent(matk);
    const matb = Number(matbRaw);
    if (!Number.isInteger(matb) || matb <= 0) {
      throw new AppError("Mã thông báo (matb) không hợp lệ", 400);
    }
    const updated = await notificationRepository.markRead(matk, matb);
    if (!updated) throw new AppError("Không tìm thấy thông báo", 404);
    return updated;
  }

  async markAllRead(matk: number) {
    await this.requireStudent(matk);
    const updatedCount = await notificationRepository.markAllRead(matk);
    return { updatedCount };
  }

  async getSettings(matk: number): Promise<ReminderSettings> {
    await this.requireStudent(matk);
    return notificationRepository.getSettings(matk);
  }

  async updateSettings(matk: number, body: Record<string, unknown>): Promise<ReminderSettings> {
    const student = await this.requireStudent(matk);
    const patch: Partial<Omit<ReminderSettings, "matk" | "updatedAt">> = {};

    const rawEnabled = body.remindersEnabled ?? body.bat_nhac_nho;
    if (rawEnabled !== undefined) {
      if (typeof rawEnabled !== "boolean") {
        throw new AppError("remindersEnabled phải là kiểu boolean", 400);
      }
      patch.remindersEnabled = rawEnabled;
    }

    const rawOverdue = body.remindOverdue ?? body.nhac_qua_han;
    if (rawOverdue !== undefined) {
      if (typeof rawOverdue !== "boolean") {
        throw new AppError("remindOverdue phải là kiểu boolean", 400);
      }
      patch.remindOverdue = rawOverdue;
    }

    const rawActivities = body.remindActivities ?? body.nhac_hoat_dong;
    if (rawActivities !== undefined) {
      if (typeof rawActivities !== "boolean") {
        throw new AppError("remindActivities phải là kiểu boolean", 400);
      }
      patch.remindActivities = rawActivities;
    }

    const rawTimezone = body.timezone;
    if (rawTimezone !== undefined) {
      if (!isValidTimezone(rawTimezone)) {
        throw new AppError("Múi giờ (timezone) không hợp lệ theo chuẩn IANA", 400);
      }
      patch.timezone = rawTimezone.trim();
    }

    const rawLeadHours = body.leadHours ?? body.moc_nhac_gio;
    if (rawLeadHours !== undefined) {
      if (!Array.isArray(rawLeadHours) || rawLeadHours.length > 10) {
        throw new AppError("leadHours phải là mảng tối đa 10 mốc số giờ", 400);
      }
      const parsedLeads = rawLeadHours.map((v) => Number(v));
      if (parsedLeads.some((n) => !Number.isInteger(n) || n < 1 || n > 720)) {
        throw new AppError("Mỗi mốc nhắc trước hạn phải là số nguyên từ 1 đến 720 giờ", 400);
      }
      patch.leadHours = [...new Set(parsedLeads)].sort((a, b) => b - a);
    }

    const saved = await notificationRepository.upsertSettings(matk, patch);
    if (saved.remindersEnabled) {
      await sweepStudentReminders(matk, student.masv);
    }
    return saved;
  }
}

export const notificationService = new NotificationService();
