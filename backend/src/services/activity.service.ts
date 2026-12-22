import { DRL_CRITERIA } from "../data/drlCriteria.js";
import { DRL_RANKS, classifyDrl, findRule, gainFrom, getRule, scoreRules } from "../utils/drl.utils.js";
import { inSemester, semesterOf } from "../utils/semester.js";
import { AppError } from "../utils/response.utils.js";
import { activityRepository } from "../repositories/activity.repository.js";
import { notificationRepository } from "../repositories/notification.repository.js";
import { studentRepository } from "../repositories/student.repository.js";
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

/** Ngày hôm nay theo giờ Việt Nam (UTC+7). */
const vnDate = (now: Date) => new Date(now.getTime() + 7 * 3600_000).toISOString().slice(0, 10);

/** Chặn mã lạ ngay lúc ghi: một mã sai trong CSDL làm hỏng cả danh sách hoạt động. */
function requireKnownCriteria(criterionIds: unknown): void {
  if (criterionIds === undefined) return;
  if (!Array.isArray(criterionIds) || !criterionIds.every((id) => findRule(id))) {
    throw new AppError("Mã tiêu chí điểm rèn luyện không hợp lệ", 400);
  }
}

/** Báo cho sinh viên đã đăng ký khi hoạt động bị sửa hoặc hủy (AC-US24-02), theo cài đặt nhắc của từng người. */
async function notifyRegistered(event: ActivityEvent, students: number[], tieuDe: string, noiDung: string) {
  const dedupeKey = `hd:${event.id}:doi:${Date.now()}`;
  for (const masv of students) {
    try {
      const student = await studentRepository.findByMasv(masv);
      if (!student) continue;
      const settings = await notificationRepository.getSettings(student.matk);
      if (!settings.remindersEnabled || !settings.remindActivities) continue;
      await notificationRepository.createIfNotExists({
        matk: student.matk,
        loai: "activity_upcoming",
        tieuDe: tieuDe.slice(0, 255),
        noiDung,
        mahd: event.id,
        dedupeKey,
      });
    } catch (err) {
      // Lỗi gửi thông báo của một người không làm hỏng việc sửa hoạt động
      console.error("[Notification]", (err as Error).message);
    }
  }
}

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
        : // Điểm chấm theo học kỳ: chỉ so với các hoạt động cùng học kỳ với hoạt động này
          gainFrom(
            ruleIds(
              events.filter((e) => inSemester(e.date, semesterOf(event.date))),
              statuses,
              ["registered", "attended"]
            ),
            event.criterionIds
          ),
  };
}

class ActivityService {
  /** `masv` bỏ trống với quản trị viên: không có dữ liệu cá nhân. */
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
    // So sánh theo ngày giờ Việt Nam để hoạt động trong ngày vẫn ghi nhận được
    if (event.date > vnDate(today)) throw new AppError("Hoạt động chưa diễn ra, chưa thể ghi nhận tham gia", 409);
    if (!(await activityRepository.confirmAttendance(masv, activityId, matk))) {
      throw new AppError("Bạn chưa đăng ký hoạt động này", 409);
    }
    return this.viewOne(activityId, masv);
  }

  async createActivity(data: any, user: { matk: number; role: string }) {
    if (user.role !== "AD") {
      throw new AppError("Chỉ quản trị viên mới được tạo hoạt động", 403);
    }
    requireKnownCriteria(data.criterionIds);
    return activityRepository.createEvent(data, user.matk);
  }

  async updateActivity(id: string, data: any, user: { matk: number; role: string }) {
    await this.requireEvent(id);
    requireKnownCriteria(data.criterionIds);
    const isAdmin = user.role === "AD";
    const before = (await activityRepository.listEvents()).find((e) => e.id === id)!;
    const updated = await activityRepository.updateEvent(id, data, user.matk, isAdmin);
    const changes = [
      before.title !== updated.title && `tên mới: ${updated.title}`,
      before.date !== updated.date && `ngày: ${before.date} → ${updated.date}`,
      before.time !== updated.time && `giờ: ${before.time} → ${updated.time}`,
      before.location !== updated.location && `địa điểm: ${before.location} → ${updated.location}`,
    ].filter(Boolean);
    // Chỉ báo khi thông tin tham dự đổi và hoạt động chưa qua
    const today = vnDate(new Date());
    if (changes.length > 0 && (before.date >= today || updated.date >= today)) {
      const students = await activityRepository.getRegisteredStudents(id);
      await notifyRegistered(updated, students, `Hoạt động thay đổi: ${before.title}`, `Thông tin mới – ${changes.join("; ")}.`);
    }
    return updated;
  }

  async deleteActivity(id: string, user: { matk: number; role: string }) {
    await this.requireEvent(id);
    const isAdmin = user.role === "AD";
    const event = (await activityRepository.listEvents()).find((e) => e.id === id)!;
    const students = await activityRepository.getRegisteredStudents(id);
    const success = await activityRepository.deleteEvent(id, user.matk, isAdmin);
    if (success && event.date >= vnDate(new Date())) {
      await notifyRegistered(event, students, `Hoạt động đã hủy: ${event.title}`, `Hoạt động dự kiến ngày ${event.date} tại ${event.location} đã bị hủy.`);
    }
    return success;
  }

  async getDrlSummary(masv: number, requested?: string, today = new Date()) {
    const snapshot = await this.snapshot(masv);
    const { statuses } = snapshot;
    const semester = requested ?? semesterOf(vnDate(today));
    const events = snapshot.events.filter((e) => inSemester(e.date, semester));
    const attended = new Set(ruleIds(events, statuses, ["attended"]));
    const planned = new Set(ruleIds(events, statuses, ["registered", "attended"]));
    const current = scoreRules(attended);
    const projected = scoreRules(planned);

    return {
      // Để trống khi chưa phân được học kỳ: điểm đang tính gộp, không được gắn nhãn một học kỳ
      semester: semesterOf(vnDate(today)) && semester,
      ranks: DRL_RANKS,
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
            groupId: group.id,
            groupName: group.name,
            groupMaxPoints: group.maxPoints,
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
