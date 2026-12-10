import {
  assignmentRepository,
  AssignmentRow,
  StudentAssignmentProgress,
} from "../repositories/assignment.repository.js";
import { classRepository } from "../repositories/class.repository.js";
import { studentRepository } from "../repositories/student.repository.js";
import { notificationRepository } from "../repositories/notification.repository.js";
import { AppError } from "../utils/response.utils.js";
import {
  AssignmentPriorityLevel,
  AssignmentProgressStatus,
  evaluateDeadlineState,
  isValidTimezone,
  parseDeadlineInput,
} from "../shared/deadline.js";

export interface StudentCaller {
  matk: number;
  masv: number;
}

export interface AssignmentListFilters {
  malh?: number;
  search?: string;
  status?: string;
  priority?: string;
  overdue?: boolean;
}

const VALID_STATUSES: AssignmentProgressStatus[] = ["pending", "in_progress", "completed"];
const VALID_PRIORITIES: AssignmentPriorityLevel[] = ["low", "medium", "high"];

const parsePositiveInt = (raw: unknown, label: string): number => {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) {
    throw new AppError(`${label} không hợp lệ`, 400);
  }
  return num;
};

const parseStatus = (raw: unknown): AssignmentProgressStatus => {
  const val = String(raw).trim().toLowerCase() as AssignmentProgressStatus;
  if (!VALID_STATUSES.includes(val)) {
    throw new AppError("Trạng thái phải là một trong: pending, in_progress, completed", 400);
  }
  return val;
};

const parsePriority = (raw: unknown): AssignmentPriorityLevel => {
  const val = String(raw).trim().toLowerCase() as AssignmentPriorityLevel;
  if (!VALID_PRIORITIES.includes(val)) {
    throw new AppError("Mức độ ưu tiên phải là một trong: low, medium, high", 400);
  }
  return val;
};

const parseHours = (raw: unknown): number => {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0 || num > 500) {
    throw new AppError("Số giờ dự kiến phải lớn hơn 0 và không quá 500", 400);
  }
  return Math.round(num * 100) / 100;
};

function toAssignmentView(
  row: AssignmentRow,
  progress: StudentAssignmentProgress | undefined,
  callerMatk: number,
  timezone: string,
  nowMs: number = Date.now(),
) {
  const status: AssignmentProgressStatus = progress?.trangThai ?? "pending";
  const priority: AssignmentPriorityLevel = progress?.mucDoUuTien ?? row.mucDoUuTienMacDinh ?? "medium";
  const estimatedHours = progress?.soGioDuKien ?? row.soGioDuKienMacDinh ?? 3;
  const deadlineIso = row.deadline ? row.deadline.toISOString() : null;
  const evalState = evaluateDeadlineState(row.deadline, status, nowMs);

  return {
    mabt: row.mabt,
    id: String(row.mabt),
    malh: row.malh,
    classId: String(row.malh),
    malop: row.malop ?? null,
    mahp: row.mahp ?? null,
    tenHocPhan: row.tenHocPhan ?? null,
    loai: row.loai ?? "",
    title: row.loai ?? "",
    noiDung: row.noiDung ?? "",
    description: row.noiDung ?? "",
    deadline: deadlineIso,
    dueDate: deadlineIso,
    timezone,
    status,
    priority,
    estimatedHours,
    isOverdue: evalState.isOverdue,
    isUrgent: evalState.isUrgent,
    remainingHours: evalState.remainingHours,
    nguoiTao: row.nguoiTao,
    canEdit: row.nguoiTao === callerMatk,
    completedAt: progress?.completedAt ? progress.completedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: (progress?.updatedAt && progress.updatedAt > row.updatedAt
      ? progress.updatedAt
      : row.updatedAt
    ).toISOString(),
  };
}

export class AssignmentService {
  async resolveStudent(matk: number): Promise<StudentCaller> {
    const profile = await studentRepository.findByMatk(matk);
    if (!profile) throw new AppError("Không tìm thấy hồ sơ sinh viên", 404);
    return { matk, masv: profile.masv };
  }

  private async resolveEffectiveTimezone(matk: number, overrideTz?: unknown): Promise<string> {
    if (overrideTz !== undefined && overrideTz !== null && overrideTz !== "") {
      if (!isValidTimezone(overrideTz)) {
        throw new AppError("Múi giờ (timezone) không hợp lệ theo chuẩn IANA", 400);
      }
      return overrideTz.trim();
    }
    const settings = await notificationRepository.getSettings(matk);
    return settings.timezone;
  }

  private parseBodyDeadline(body: Record<string, unknown>, timezone: string): Date | null | undefined {
    const raw =
      body.deadline !== undefined
        ? body.deadline
        : body.dueDate !== undefined
          ? body.dueDate
          : body.due_date;
    if (raw === undefined) return undefined;
    if (raw === null || String(raw).trim() === "") return null;
    const parsed = parseDeadlineInput(String(raw), timezone);
    if (!parsed) {
      throw new AppError("Định dạng hạn nộp (deadline) không hợp lệ", 400);
    }
    return parsed;
  }

  /** Danh sách bài tập thuộc các lớp mà sinh viên đang theo học (kèm trạng thái cá nhân). */
  async listForStudent(caller: StudentCaller, filters: AssignmentListFilters = {}, nowMs = Date.now()) {
    const enrolledMalh = await classRepository.findIdsByStudent(caller.masv);
    if (filters.malh !== undefined && (!Number.isInteger(filters.malh) || filters.malh <= 0)) {
      throw new AppError("Mã lớp (malh) không hợp lệ", 400);
    }
    const timezone = await this.resolveEffectiveTimezone(caller.matk);
    const rows = await assignmentRepository.listByClasses(enrolledMalh, {
      malh: filters.malh,
      search: filters.search,
    });
    const progressMap = await assignmentRepository.getProgressMap(
      caller.masv,
      rows.map((r) => r.mabt),
    );

    let views = rows.map((r) => toAssignmentView(r, progressMap.get(r.mabt), caller.matk, timezone, nowMs));

    if (filters.status && filters.status !== "all") {
      const targetStatus = parseStatus(filters.status);
      views = views.filter((v) => v.status === targetStatus);
    }
    if (filters.priority && filters.priority !== "all") {
      const targetPriority = parsePriority(filters.priority);
      views = views.filter((v) => v.priority === targetPriority);
    }
    if (filters.overdue === true) {
      views = views.filter((v) => v.isOverdue);
    }

    views.sort((a, b) => {
      if ((a.status === "completed") !== (b.status === "completed")) {
        return a.status === "completed" ? 1 : -1;
      }
      const da = a.deadline ? new Date(a.deadline).getTime() : Number.MAX_SAFE_INTEGER;
      const dbTime = b.deadline ? new Date(b.deadline).getTime() : Number.MAX_SAFE_INTEGER;
      if (da !== dbTime) return da - dbTime;
      return b.mabt - a.mabt;
    });

    return views;
  }

  async listByClassForStudent(caller: StudentCaller, malhRaw: unknown) {
    const malh = parsePositiveInt(malhRaw, "Mã lớp (malh)");
    if (!(await classRepository.findByMalh(malh))) {
      throw new AppError("Không tìm thấy lớp học", 404);
    }
    const enrolledMalh = await classRepository.findIdsByStudent(caller.masv);
    if (!enrolledMalh.includes(malh)) {
      throw new AppError("Bạn không có quyền xem bài tập của lớp học này", 403);
    }
    return this.listForStudent(caller, { malh });
  }

  async getByIdForStudent(caller: StudentCaller, mabtRaw: unknown) {
    const mabt = parsePositiveInt(mabtRaw, "Mã bài tập (mabt)");
    const row = await assignmentRepository.findById(mabt);
    if (!row) throw new AppError("Không tìm thấy bài tập", 404);

    const enrolledMalh = await classRepository.findIdsByStudent(caller.masv);
    if (!enrolledMalh.includes(row.malh)) {
      throw new AppError("Bạn không thuộc lớp học của bài tập này", 403);
    }
    const timezone = await this.resolveEffectiveTimezone(caller.matk);
    const progressMap = await assignmentRepository.getProgressMap(caller.masv, [row.mabt]);
    return toAssignmentView(row, progressMap.get(row.mabt), caller.matk, timezone);
  }

  async createForStudent(caller: StudentCaller, body: Record<string, unknown>, paramMalh?: unknown) {
    const rawMalh = paramMalh !== undefined ? paramMalh : (body.malh ?? body.classId);
    if (rawMalh === undefined || rawMalh === null || rawMalh === "") {
      throw new AppError("Cần chỉ định mã lớp học phần (malh)", 400);
    }
    const malh = parsePositiveInt(rawMalh, "Mã lớp (malh)");
    if (!(await classRepository.findByMalh(malh))) {
      throw new AppError("Không tìm thấy lớp học", 404);
    }
    const enrolledMalh = await classRepository.findIdsByStudent(caller.masv);
    if (!enrolledMalh.includes(malh)) {
      throw new AppError("Bạn không tham gia lớp học này", 403);
    }

    const rawTitle = body.title ?? body.tieu_de ?? body.loai;
    const loai = typeof rawTitle === "string" ? rawTitle.trim() : "";
    if (!loai) {
      throw new AppError("Tên bài tập / nhiệm vụ không được để trống", 400);
    }

    const rawDesc = body.description ?? body.noiDung ?? body.noi_dung ?? body.mo_ta ?? "";
    const noiDung = typeof rawDesc === "string" ? rawDesc.trim() : "";

    const timezone = await this.resolveEffectiveTimezone(caller.matk, body.timezone);
    const deadline = this.parseBodyDeadline(body, timezone) ?? null;

    const rawStatus = body.status ?? body.trang_thai;
    const status = rawStatus !== undefined ? parseStatus(rawStatus) : "pending";
    const rawPriority = body.priority ?? body.muc_do_uu_tien;
    const priority = rawPriority !== undefined ? parsePriority(rawPriority) : "medium";
    const rawHours = body.estimatedHours ?? body.so_gio_du_kien ?? body.estimated_hours;
    const estimatedHours = rawHours !== undefined ? parseHours(rawHours) : 3;

    const created = await assignmentRepository.create({
      malh,
      loai,
      noiDung,
      deadline,
      nguoiTao: caller.matk,
      mucDoUuTienMacDinh: priority,
      soGioDuKienMacDinh: estimatedHours,
    });
    const progress = await assignmentRepository.upsertProgress(created.mabt, caller.masv, {
      trangThai: status,
      mucDoUuTien: priority,
      soGioDuKien: estimatedHours,
    });
    return toAssignmentView(created, progress, caller.matk, timezone);
  }

  async updateForStudent(caller: StudentCaller, mabtRaw: unknown, body: Record<string, unknown>) {
    const mabt = parsePositiveInt(mabtRaw, "Mã bài tập (mabt)");
    const current = await assignmentRepository.findById(mabt);
    if (!current) throw new AppError("Không tìm thấy bài tập", 404);

    const enrolledMalh = await classRepository.findIdsByStudent(caller.masv);
    if (!enrolledMalh.includes(current.malh)) {
      throw new AppError("Bạn không thuộc lớp học của bài tập này", 403);
    }
    if (current.nguoiTao !== caller.matk) {
      throw new AppError("Chỉ người tạo bài tập mới được chỉnh sửa nội dung và hạn nộp", 403);
    }

    const timezone = await this.resolveEffectiveTimezone(caller.matk, body.timezone);
    const patch: Parameters<typeof assignmentRepository.update>[1] = {};

    const rawMalh = body.malh ?? body.classId;
    if (rawMalh !== undefined) {
      const nextMalh = parsePositiveInt(rawMalh, "Mã lớp (malh)");
      if (!(await classRepository.findByMalh(nextMalh))) {
        throw new AppError("Không tìm thấy lớp học", 404);
      }
      if (!enrolledMalh.includes(nextMalh)) {
        throw new AppError("Bạn không tham gia lớp học đích", 403);
      }
      patch.malh = nextMalh;
    }

    const rawTitle = body.title ?? body.tieu_de ?? body.loai;
    if (rawTitle !== undefined) {
      const loai = String(rawTitle).trim();
      if (!loai) throw new AppError("Tên bài tập không được để trống", 400);
      patch.loai = loai;
    }

    const rawDesc = body.description ?? body.noiDung ?? body.noi_dung ?? body.mo_ta;
    if (rawDesc !== undefined) {
      patch.noiDung = String(rawDesc).trim();
    }

    const deadline = this.parseBodyDeadline(body, timezone);
    if (deadline !== undefined) {
      patch.deadline = deadline;
    }

    const progressMap = await assignmentRepository.getProgressMap(caller.masv, [mabt]);
    const existingProgress = progressMap.get(mabt);

    const rawStatus = body.status ?? body.trang_thai;
    const status = rawStatus !== undefined ? parseStatus(rawStatus) : (existingProgress?.trangThai ?? "pending");
    const rawPriority = body.priority ?? body.muc_do_uu_tien;
    const priority =
      rawPriority !== undefined
        ? parsePriority(rawPriority)
        : (existingProgress?.mucDoUuTien ?? current.mucDoUuTienMacDinh);
    const rawHours = body.estimatedHours ?? body.so_gio_du_kien ?? body.estimated_hours;
    const estimatedHours =
      rawHours !== undefined
        ? parseHours(rawHours)
        : (existingProgress?.soGioDuKien ?? current.soGioDuKienMacDinh);

    if (rawPriority !== undefined) patch.mucDoUuTienMacDinh = priority;
    if (rawHours !== undefined) patch.soGioDuKienMacDinh = estimatedHours;

    const updatedRow = (await assignmentRepository.update(mabt, patch)) ?? current;
    const progress = await assignmentRepository.upsertProgress(mabt, caller.masv, {
      trangThai: status,
      mucDoUuTien: priority,
      soGioDuKien: estimatedHours,
    });

    return toAssignmentView(updatedRow, progress, caller.matk, timezone);
  }

  /** Cập nhật tiến độ cá nhân (pending / in_progress / completed, priority, estimatedHours) của riêng SV gọi API. */
  async updatePersonalProgress(
    caller: StudentCaller,
    mabtRaw: unknown,
    body: Record<string, unknown>,
    toggleIfNoStatus = false,
  ) {
    const mabt = parsePositiveInt(mabtRaw, "Mã bài tập (mabt)");
    const row = await assignmentRepository.findById(mabt);
    if (!row) throw new AppError("Không tìm thấy bài tập", 404);

    const enrolledMalh = await classRepository.findIdsByStudent(caller.masv);
    if (!enrolledMalh.includes(row.malh)) {
      throw new AppError("Bạn không thuộc lớp học của bài tập này", 403);
    }

    const progressMap = await assignmentRepository.getProgressMap(caller.masv, [mabt]);
    const current = progressMap.get(mabt);
    const currentStatus = current?.trangThai ?? "pending";

    const rawStatus = body.status ?? body.trang_thai;
    let nextStatus: AssignmentProgressStatus;
    if (rawStatus !== undefined) {
      nextStatus = parseStatus(rawStatus);
    } else if (toggleIfNoStatus) {
      nextStatus = currentStatus === "completed" ? "pending" : "completed";
    } else {
      nextStatus = currentStatus;
    }

    const rawPriority = body.priority ?? body.muc_do_uu_tien;
    const nextPriority =
      rawPriority !== undefined ? parsePriority(rawPriority) : (current?.mucDoUuTien ?? row.mucDoUuTienMacDinh);

    const rawHours = body.estimatedHours ?? body.so_gio_du_kien ?? body.estimated_hours;
    const nextHours =
      rawHours !== undefined ? parseHours(rawHours) : (current?.soGioDuKien ?? row.soGioDuKienMacDinh);

    if (!toggleIfNoStatus && rawStatus === undefined && rawPriority === undefined && rawHours === undefined) {
      throw new AppError("Cần gửi ít nhất một trường: status, priority, estimatedHours", 400);
    }

    const saved = await assignmentRepository.upsertProgress(mabt, caller.masv, {
      trangThai: nextStatus,
      mucDoUuTien: nextPriority,
      soGioDuKien: nextHours,
    });
    const timezone = await this.resolveEffectiveTimezone(caller.matk);
    return toAssignmentView(row, saved, caller.matk, timezone);
  }

  async deleteForStudent(caller: StudentCaller, mabtRaw: unknown) {
    const mabt = parsePositiveInt(mabtRaw, "Mã bài tập (mabt)");
    const row = await assignmentRepository.findById(mabt);
    if (!row) throw new AppError("Không tìm thấy bài tập", 404);

    if (row.nguoiTao !== caller.matk) {
      throw new AppError("Chỉ người tạo bài tập mới được xóa bài tập này", 403);
    }
    await assignmentRepository.softDelete(mabt);
  }

  // ==================== GROUPS ====================

  private async requireAssignmentEnrollment(caller: StudentCaller, mabtRaw: unknown): Promise<AssignmentRow> {
    const mabt = parsePositiveInt(mabtRaw, "Mã bài tập (mabt)");
    const assignment = await assignmentRepository.findById(mabt);
    if (!assignment) throw new AppError("Không tìm thấy bài tập", 404);
    const enrolledMalh = await classRepository.findIdsByStudent(caller.masv);
    if (!enrolledMalh.includes(assignment.malh)) {
      throw new AppError("Bạn không thuộc lớp học của bài tập này", 403);
    }
    return assignment;
  }

  private async requireGroupEnrollment(caller: StudentCaller, manhomRaw: unknown) {
    const manhom = parsePositiveInt(manhomRaw, "Mã nhóm (manhom)");
    const group = await assignmentRepository.getGroupById(manhom);
    if (!group) throw new AppError("Không tìm thấy nhóm", 404);
    const assignment = await this.requireAssignmentEnrollment(caller, group.mabt);
    const members = await assignmentRepository.getGroupMembers(manhom);
    return { group, assignment, members };
  }

  async getGroups(caller: StudentCaller, mabtRaw: unknown) {
    const assignment = await this.requireAssignmentEnrollment(caller, mabtRaw);
    const groups = await assignmentRepository.getGroupsByAssignment(assignment.mabt);
    return Promise.all(
      groups.map(async (g) => ({
        ...g,
        createdAt: g.createdAt.toISOString(),
        members: await assignmentRepository.getGroupMembers(g.manhom),
      })),
    );
  }

  async getGroupById(caller: StudentCaller, manhomRaw: unknown) {
    const { group, members } = await this.requireGroupEnrollment(caller, manhomRaw);
    return { ...group, createdAt: group.createdAt.toISOString(), members };
  }

  async getGroupMembers(caller: StudentCaller, manhomRaw: unknown) {
    const { members } = await this.requireGroupEnrollment(caller, manhomRaw);
    return members;
  }

  async createGroup(caller: StudentCaller, mabtRaw: unknown, body: Record<string, unknown>) {
    const assignment = await this.requireAssignmentEnrollment(caller, mabtRaw);
    const rawTopic = body.deTai ?? body.de_tai;
    const deTai = typeof rawTopic === "string" ? rawTopic.trim() : "";
    if (!deTai) {
      throw new AppError("Tên đề tài nhóm không được để trống", 400);
    }

    const existingGroup = await assignmentRepository.findStudentGroupInAssignment(assignment.mabt, caller.masv);
    if (existingGroup) {
      throw new AppError("Bạn đã tham gia một nhóm của bài tập này", 409);
    }

    const created = await assignmentRepository.createGroup({
      mabt: assignment.mabt,
      deTai,
      nguoiTao: caller.matk,
    });
    // Luôn lấy masv từ token của người tạo, bỏ qua masv do client gửi
    await assignmentRepository.addMemberToGroup(created.manhom, caller.masv);
    return this.getGroupById(caller, created.manhom);
  }

  async updateGroup(caller: StudentCaller, manhomRaw: unknown, body: Record<string, unknown>) {
    const { group, members } = await this.requireGroupEnrollment(caller, manhomRaw);
    if (!members.some((m) => m.masv === caller.masv)) {
      throw new AppError("Chỉ thành viên trong nhóm mới được chỉnh sửa đề tài", 403);
    }
    const rawTopic = body.deTai ?? body.de_tai;
    const deTai = typeof rawTopic === "string" ? rawTopic.trim() : "";
    if (!deTai) {
      throw new AppError("Tên đề tài nhóm không được để trống", 400);
    }
    const updated = await assignmentRepository.updateGroup(group.manhom, deTai);
    return {
      ...(updated ?? group),
      createdAt: (updated ?? group).createdAt.toISOString(),
      members,
    };
  }

  async deleteGroup(caller: StudentCaller, manhomRaw: unknown) {
    const { group, members } = await this.requireGroupEnrollment(caller, manhomRaw);
    const isMember = members.some((m) => m.masv === caller.masv);
    if (!isMember) {
      throw new AppError("Bạn không phải thành viên của nhóm này", 403);
    }
    if (members.length > 1) {
      throw new AppError("Nhóm vẫn còn thành viên khác; vui lòng chọn Rời nhóm", 409);
    }
    await assignmentRepository.softDeleteGroup(group.manhom);
  }

  async addMember(caller: StudentCaller, manhomRaw: unknown, targetMasvRaw: unknown) {
    const targetMasv = parsePositiveInt(targetMasvRaw, "Mã sinh viên (masv)");
    if (targetMasv !== caller.masv) {
      throw new AppError("Chỉ được phép tự đăng ký tham gia nhóm cho chính mình", 403);
    }
    const { group } = await this.requireGroupEnrollment(caller, manhomRaw);
    const existing = await assignmentRepository.findStudentGroupInAssignment(group.mabt, caller.masv);
    if (existing) {
      throw new AppError("Bạn đã tham gia một nhóm của bài tập này", 409);
    }
    await assignmentRepository.addMemberToGroup(group.manhom, caller.masv);
    return this.getGroupById(caller, group.manhom);
  }

  async removeMember(caller: StudentCaller, manhomRaw: unknown, targetMasvRaw: unknown) {
    const targetMasv = parsePositiveInt(targetMasvRaw, "Mã sinh viên (masv)");
    if (targetMasv !== caller.masv) {
      throw new AppError("Không được phép xóa sinh viên khác khỏi nhóm", 403);
    }
    const { group, members } = await this.requireGroupEnrollment(caller, manhomRaw);
    if (!members.some((m) => m.masv === caller.masv)) {
      throw new AppError("Bạn không ở trong nhóm này", 404);
    }
    await assignmentRepository.removeMemberFromGroup(group.manhom, caller.masv);
    const remaining = await assignmentRepository.getGroupMembers(group.manhom);
    let groupDeleted = false;
    if (remaining.length === 0) {
      await assignmentRepository.softDeleteGroup(group.manhom);
      groupDeleted = true;
    }
    return { manhom: group.manhom, masv: caller.masv, groupDeleted };
  }
}

export const assignmentService = new AssignmentService();
