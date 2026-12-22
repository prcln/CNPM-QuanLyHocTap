import { scheduleRepository, ScheduleItem } from "../repositories/schedule.repository.js";
import { classRepository } from "../repositories/class.repository.js";
import { classAccessService } from "./classAccess.service.js";
import {
  cleanSemester,
  cleanSession,
  cleanSessions,
  describeSlot,
  MAX_WEEKS,
  roomKey,
  SessionInput,
  slotsOverlap,
} from "../utils/schedule.utils.js";
import { AppError } from "../utils/response.utils.js";
import { JwtUserPayload } from "../types/auth.types.js";

const clash = (reason: string, other: ScheduleItem) =>
  new AppError(`Trùng lịch ${reason} với lớp ${other.malop} (${other.mahp}), ${describeSlot(other)}`, 409);

export class ScheduleService {
  async getStudentSchedule(masv: number, semester?: string) {
    return scheduleRepository.find({ malhIn: await classRepository.findIdsByStudent(masv), semester });
  }

  async getClassSchedule(malh: number) {
    return scheduleRepository.find({ malhIn: [malh] });
  }

  /** Chỉ các lớp người dùng được thấy (quản trị viên thấy tất cả). */
  async getVisible(user: JwtUserPayload, semester?: string) {
    return scheduleRepository.find({ malhIn: await classAccessService.visibleClassIds(user), semester });
  }

  async getById(user: JwtUserPayload, malichhoc: number) {
    const malhIn = await classAccessService.visibleClassIds(user);
    const [found] = Number.isInteger(malichhoc) && malichhoc > 0
      ? await scheduleRepository.find({ malhIn, malichhoc })
      : [];
    if (!found) throw new AppError("Không tìm thấy lịch học", 404);
    return found;
  }

  async create(malh: number, body: Record<string, unknown>) {
    const cls = await classRepository.findByMalh(malh);
    if (!cls) throw new AppError("Không tìm thấy lớp học", 404);
    const session = cleanSession(body, await this.maxWeek(cls.hocKy.trim()));
    await this.assertFree(malh, cls.hocKy.trim(), session);
    const malichhoc = await scheduleRepository.create(malh, session);
    const [created] = await scheduleRepository.find({ malichhoc });
    return created;
  }

  /** Cho phép gửi một phần; kiểm tra trên bản ghi sau khi gộp. */
  async update(malichhoc: number, body: Record<string, unknown>) {
    const [current] = await scheduleRepository.find({ malichhoc });
    if (!current) throw new AppError("Không tìm thấy lịch học", 404);
    const session = cleanSession({ ...current, ...body }, await this.maxWeek(current.hocKy));
    await this.assertFree(current.malh, current.hocKy, session, malichhoc);
    await scheduleRepository.update(malichhoc, session);
    const [updated] = await scheduleRepository.find({ malichhoc });
    return updated;
  }

  async remove(malichhoc: number) {
    const [current] = await scheduleRepository.find({ malichhoc });
    if (!current) throw new AppError("Không tìm thấy lịch học", 404);
    await scheduleRepository.delete(malichhoc);
  }

  /** Gọi trước khi thêm sinh viên vào lớp. */
  async assertCanJoin(malh: number, who: { masv: number }) {
    const target = await scheduleRepository.find({ malhIn: [malh] });
    if (target.length === 0) return;
    await this.assertStudentFree(who.masv, target[0].hocKy, target, malh);
  }

  /** Chỉ so với lịch của chính sinh viên; `ignoreMalh` là lớp đang được xếp lịch. */
  async assertStudentFree(masv: number, semester: string, sessions: SessionInput[], ignoreMalh?: number) {
    if (sessions.length === 0) return;
    const theirClasses = await classRepository.findIdsByStudent(masv);
    const theirs = await scheduleRepository.find({ malhIn: theirClasses.filter((id) => id !== ignoreMalh), semester });
    for (const session of sessions) {
      const other = theirs.find((o) => slotsOverlap(session, o));
      if (other) throw clash("học của sinh viên", other);
    }
  }

  /**
   * Lịch sinh viên tự nhập cho môn của mình. Không so trùng phòng: nhiều sinh viên có thể
   * cùng tự thêm một lớp ngoài đời nên trùng cả giờ lẫn phòng là bình thường.
   */
  async cleanStudentSessions(masv: number, semester: string, input: unknown, ignoreMalh?: number) {
    const sessions = cleanSessions(input, await this.maxWeek(semester));
    await this.assertStudentFree(masv, semester, sessions, ignoreMalh);
    return sessions;
  }

  async replaceSessions(malh: number, sessions: SessionInput[]) {
    await scheduleRepository.replaceForClass(malh, sessions);
  }

  /** Gọi trước khi chuyển một lớp sang học kỳ khác. */
  async assertCanMove(malh: number, semester: string) {
    for (const session of await scheduleRepository.find({ malhIn: [malh] })) {
      await this.assertFree(malh, semester, session, session.malichhoc);
    }
  }

  getSemesters() {
    return scheduleRepository.semesters();
  }

  async saveSemester(code: string, body: Record<string, unknown>) {
    const semester = cleanSemester(code, body);
    const sessions = await scheduleRepository.find({ semester: code });
    const lastUsed = Math.max(0, ...sessions.flatMap((s) => s.tuanHoc));
    if (semester.soTuan < lastUsed) {
      throw new AppError(`Đã có lịch học ở tuần ${lastUsed}, không thể giảm số tuần`, 409);
    }
    await scheduleRepository.saveSemester(semester);
    return semester;
  }

  private async maxWeek(code: string) {
    return (await this.getSemesters()).find((s) => s.hocKy === code)?.soTuan ?? MAX_WEEKS;
  }

  /** Một buổi học không được đụng phòng, sinh viên hay chính lớp đó. */
  private async assertFree(malh: number, semester: string, session: SessionInput, ignore?: number) {
    const overlapping = (await scheduleRepository.find({ semester })).filter(
      (o) => o.malichhoc !== ignore && slotsOverlap(session, o)
    );
    if (overlapping.length === 0) return;

    const room = roomKey(session);
    const { students } = await scheduleRepository.members([malh, ...overlapping.map((o) => o.malh)]);
    const myStudents = new Set(students.filter((x) => x.malh === malh).map((x) => x.masv));

    for (const other of overlapping) {
      if (other.malh === malh) throw clash("trong cùng lớp", other);
      if (room && roomKey(other) === room) throw clash(`phòng ${session.phongHoc}`, other);
      const shared = students.filter((x) => x.malh === other.malh && myStudents.has(x.masv)).length;
      if (shared) throw clash(`của ${shared} sinh viên`, other);
    }
  }
}

export const scheduleService = new ScheduleService();
