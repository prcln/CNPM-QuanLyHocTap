import { DRL_CRITERIA } from "../data/drlCriteria.js";
import { classifyDrl, gainFrom, getRule, scoreRules } from "../utils/drl.utils.js";
import { AppError } from "../utils/response.utils.js";
import { activityRepository } from "../repositories/activity.repository.js";
import type { ActivityEvent, Participation } from "../data/demoActivities.js";

export interface ExtracurricularActivityData extends ActivityEvent {
  drlPoints: number;
  drlCriterion: string;
  registered: boolean;
  attended: boolean;
  /** Điểm tổng tăng thêm nếu đăng ký hoạt động này */
  gain: number;
}

type Statuses = Map<string, Participation>;

/** Các tiêu chí đạt được từ những hoạt động có trạng thái nằm trong `wanted`. */
function ruleIds(events: ActivityEvent[], statuses: Statuses, wanted: Participation[]): number[] {
  return events
    .filter((event) => {
      const status = statuses.get(event.id);
      return status !== undefined && wanted.includes(status);
    })
    .flatMap((event) => event.criterionIds);
}

function toView(
  event: ActivityEvent,
  events: ActivityEvent[],
  statuses: Statuses,
  isStudent: boolean
): ExtracurricularActivityData {
  const status = statuses.get(event.id);
  const rules = event.criterionIds.map(getRule);
  return {
    ...event,
    drlPoints: rules.reduce((total, rule) => total + rule.maxPoints, 0),
    drlCriterion: rules.map((rule) => rule.name).join("; "),
    registered: status !== undefined,
    attended: status === "attended",
    gain:
      !isStudent || status !== undefined
        ? 0
        : gainFrom(ruleIds(events, statuses, ["registered", "attended"]), event.criterionIds),
  };
}

class ActivityService {
  /** `masv` bỏ trống với giảng viên / quản trị: không có dữ liệu cá nhân. */
  private async snapshot(masv?: number) {
    const [events, statuses] = await Promise.all([
      activityRepository.listEvents(),
      masv === undefined ? Promise.resolve<Statuses>(new Map()) : activityRepository.listParticipation(masv),
    ]);
    return { events, statuses };
  }

  private async requireEvent(activityId: string): Promise<void> {
    const events = await activityRepository.listEvents();
    if (!events.some((e) => e.id === activityId)) {
      throw new AppError("Không tìm thấy hoạt động ngoại khóa", 404);
    }
  }

  private async viewOne(activityId: string, masv: number): Promise<ExtracurricularActivityData> {
    const { events, statuses } = await this.snapshot(masv);
    return toView(events.find((e) => e.id === activityId)!, events, statuses, true);
  }

  async getActivities(
    masv?: number,
    filters: { category?: string; registeredOnly?: boolean; missingOnly?: boolean } = {}
  ): Promise<ExtracurricularActivityData[]> {
    const { category, registeredOnly, missingOnly } = filters;
    const { events, statuses } = await this.snapshot(masv);
    return events
      .map((event) => toView(event, events, statuses, masv !== undefined))
      .filter((a) => !category || category === "all" || a.category === category)
      .filter((a) => !registeredOnly || a.registered)
      .filter((a) => !missingOnly || a.gain > 0)
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  async toggleRegister(masv: number, activityId: string): Promise<ExtracurricularActivityData> {
    await this.requireEvent(activityId);
    const outcome = await activityRepository.toggleRegistration(masv, activityId);
    if (outcome === "attended") {
      throw new AppError("Hoạt động đã được xác nhận tham gia, không thể hủy", 409);
    }
    if (outcome === "full") {
      throw new AppError("Hoạt động đã đủ số lượng đăng ký", 409);
    }
    return this.viewOne(activityId, masv);
  }

  /** Sinh viên tự ghi nhận đã tham gia: phải đã đăng ký và hoạt động đã diễn ra (BR-12: số liệu tự theo dõi). */
  async attend(masv: number, activityId: string, matk: number, today = new Date()): Promise<ExtracurricularActivityData> {
    const events = await activityRepository.listEvents();
    const event = events.find((e) => e.id === activityId);
    if (!event) throw new AppError("Không tìm thấy hoạt động ngoại khóa", 404);
    // So sánh theo ngày giờ Việt Nam (UTC+7) để hoạt động trong ngày vẫn ghi nhận được
    const vnToday = new Date(today.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
    if (event.date > vnToday) throw new AppError("Hoạt động chưa diễn ra, chưa thể ghi nhận tham gia", 409);
    if (!(await activityRepository.confirmAttendance(masv, activityId, matk))) {
      throw new AppError("Bạn chưa đăng ký hoạt động này", 409);
    }
    return this.viewOne(activityId, masv);
  }

  async createActivity(data: any, user: { matk: number; role: string }) {
    if (user.role !== "GV" && user.role !== "AD") {
      throw new AppError("Chỉ giảng viên hoặc quản trị viên mới được tạo hoạt động", 403);
    }
    return activityRepository.createEvent(data, user.matk);
  }

  async updateActivity(id: string, data: any, user: { matk: number; role: string }) {
    await this.requireEvent(id);
    const isAdmin = user.role === "AD";
    const updated = await activityRepository.updateEvent(id, data, user.matk, isAdmin);
    // Notify registered students
    const students = await activityRepository.getRegisteredStudents(id);
    if (students.length > 0) {
      console.log(`[Notification] Hoạt động "${updated.title}" đã được cập nhật. Đã gửi thông báo cho ${students.length} sinh viên.`);
    }
    return updated;
  }

  async deleteActivity(id: string, user: { matk: number; role: string }) {
    await this.requireEvent(id);
    const isAdmin = user.role === "AD";
    const students = await activityRepository.getRegisteredStudents(id);
    const success = await activityRepository.deleteEvent(id, user.matk, isAdmin);
    if (success && students.length > 0) {
      console.log(`[Notification] Hoạt động "${id}" đã bị hủy. Đã gửi thông báo cho ${students.length} sinh viên.`);
    }
    return success;
  }

  async getDrlSummary(masv: number) {
    const { events, statuses } = await this.snapshot(masv);
    const attended = new Set(ruleIds(events, statuses, ["attended"]));
    const planned = new Set(ruleIds(events, statuses, ["registered", "attended"]));
    const current = scoreRules(attended);
    const projected = scoreRules(planned);

    return {
      totalDrl: current.total,
      projectedDrl: projected.total,
      ...classifyDrl(current.total),
      criteriaBreakdown: DRL_CRITERIA.map((section, index) => ({
        criterionId: section.id,
        name: section.name,
        maxScore: section.maxPoints,
        currentScore: current.sections[index],
        projectedScore: projected.sections[index],
        rules: section.groups.flatMap((group) =>
          group.rules.map((rule) => ({
            id: rule.id,
            name: rule.name,
            maxPoints: rule.maxPoints,
            status: attended.has(rule.id) ? "earned" : planned.has(rule.id) ? "planned" : "missing",
          }))
        ),
      })),
    };
  }
}

export const activityService = new ActivityService();
