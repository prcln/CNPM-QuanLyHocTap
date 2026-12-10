import { classRepository, ClassData } from "../repositories/class.repository.js";
import { courseRepository } from "../repositories/course.repository.js";
import { studentRepository } from "../repositories/student.repository.js";
import { lecturerRepository } from "../repositories/lecturer.repository.js";
import { scheduleService } from "./schedule.service.js";
import { AppError } from "../utils/response.utils.js";

export interface ClassQueryFilters {
  semester?: string;
  courseId?: string;
  search?: string;
  page?: number;
  limit?: number;
  malhIn?: number[];
}

type ClassInput = Omit<ClassData, "malh">;

/** Chỉ nhận các cột được phép ghi; bỏ qua `deletedAt`, `malh`... do client gửi. */
function pickClassInput(body: Record<string, unknown>): Partial<ClassInput> {
  const input: Partial<ClassInput> = {};
  const text = (v: unknown) => String(v).trim();
  if (body.mahp !== undefined) input.mahp = text(body.mahp).toUpperCase();
  if (body.malop !== undefined) input.malop = text(body.malop);
  const hocKy = body.hocKy ?? body.hoc_ky;
  if (hocKy !== undefined) input.hocKy = text(hocKy);
  const hocKyPhu = body.hocKyPhu ?? body.hoc_ky_phu;
  if (hocKyPhu !== undefined) input.hocKyPhu = text(hocKyPhu);
  const malhLt = body.malhLt !== undefined ? body.malhLt : body.malh_lt;
  if (malhLt !== undefined) input.malhLt = malhLt === null ? null : Number(malhLt);
  if (body.loai !== undefined) input.loai = text(body.loai);
  const trongsoQt = body.trongsoQt ?? body.trongso_qt ?? body.trongSoQt;
  if (trongsoQt !== undefined) {
    const num = Number(trongsoQt);
    input.trongsoQt = Number.isFinite(num) ? num.toFixed(2) : text(trongsoQt);
  }
  const hinhThuc = body.hinhthucGiangday ?? body.hinhthuc_giangday;
  if (hinhThuc !== undefined) input.hinhthucGiangday = text(hinhThuc);
  return input;
}

export class ClassService {
  async getClasses(filters: ClassQueryFilters = {}) {
    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20));
    const offset = (page - 1) * limit;

    const res = await classRepository.findAll({ ...filters, limit, offset });
    return {
      items: res.items,
      pagination: { total: res.total, page, limit, totalPages: Math.ceil(res.total / limit) },
    };
  }

  async getClassById(malh: number) {
    return classRepository.findByMalh(malh);
  }

  private async validate(next: ClassInput, malh?: number): Promise<void> {
    if (!/^\d{6}$/.test(next.malop)) throw new AppError("malop phải gồm 6 chữ số", 400);
    if (!/^\d{5}$/.test(next.hocKy)) throw new AppError("hocKy phải gồm 5 chữ số, ví dụ 20261", 400);
    const weight = Number(next.trongsoQt);
    if (!Number.isFinite(weight) || !(weight >= 0 && weight <= 1)) {
      throw new AppError("trongsoQt phải nằm trong khoảng 0 đến 1", 400);
    }

    if (next.malhLt != null) {
      const theory = next.malhLt === malh ? null : await classRepository.findByMalh(next.malhLt);
      if (!theory || theory.mahp !== next.mahp || theory.hocKy !== next.hocKy) {
        throw new AppError("malhLt phải trỏ tới một lớp khác cùng học phần và cùng học kỳ", 400);
      }
    }
  }

  async createClass(body: Record<string, unknown>) {
    const next = { hocKy: "20261", trongsoQt: "0.40", ...pickClassInput(body) } as ClassInput;
    const course = await courseRepository.findByMahp(next.mahp);
    if (!course) {
      throw new AppError("Không tìm thấy học phần (mahp)", 404);
    }
    await this.validate(next);
    const created = await classRepository.create({
      ...next,
      tenHocPhan: course.ten,
      tinChi: course.tinChiDaoTao ?? 3,
    });
    return classRepository.findByMalh(created.malh);
  }

  async updateClass(malh: number, body: Record<string, unknown>) {
    const current = await classRepository.findByMalh(malh);
    if (!current) throw new AppError("Không tìm thấy lớp học", 404);
    const changes = pickClassInput(body);
    if (changes.mahp && changes.mahp !== current.mahp) {
      // Đổi học phần sẽ làm sai lệch điểm đã chấm của lớp
      throw new AppError("Không thể đổi học phần của lớp đã tạo", 400);
    }
    if (Object.keys(changes).length === 0) return current;
    await this.validate({ ...current, ...changes }, malh);
    if (changes.hocKy && changes.hocKy !== current.hocKy.trim()) {
      await scheduleService.assertCanMove(malh, changes.hocKy);
    }
    await classRepository.update(malh, changes);
    return classRepository.findByMalh(malh);
  }

  async deleteClass(malh: number, deletedBy: number) {
    if (!(await classRepository.softDelete(malh, deletedBy))) {
      throw new AppError("Không tìm thấy lớp học", 404);
    }
  }

  private async requireClass(malh: number): Promise<ClassData> {
    const found = await classRepository.findByMalh(malh);
    if (!found) throw new AppError("Không tìm thấy lớp học", 404);
    return found;
  }

  private async requireStudent(masv: number) {
    if (!(await studentRepository.findByMasv(masv))) throw new AppError("Không tìm thấy sinh viên", 404);
  }

  async getStudents(malh: number) {
    return classRepository.getStudentsInClass(malh);
  }

  /** Dùng chung cho sinh viên tự đăng ký và quản trị viên thêm vào lớp. */
  async addStudent(malh: number, masv: number) {
    const target = await this.requireClass(malh);
    await this.requireStudent(masv);

    const mine = await studentRepository.getClassesByStudent(masv, target.hocKy);
    if (mine.some((c) => c.malh === malh)) throw new AppError("Sinh viên đã ở trong lớp này", 409);
    if (mine.some((c) => c.mahp === target.mahp && c.loai === target.loai)) {
      throw new AppError("Đã đăng ký một lớp khác cùng học phần và loại lớp trong học kỳ này", 409);
    }
    await scheduleService.assertCanJoin(malh, { masv });
    await studentRepository.registerClass(masv, malh);
  }

  async removeStudent(malh: number, masv: number) {
    await this.requireClass(malh);
    if (!(await classRepository.findIdsByStudent(masv)).includes(malh)) {
      throw new AppError("Sinh viên không ở trong lớp này", 404);
    }
    await studentRepository.unregisterClass(masv, malh);
  }

  async getLecturers(malh: number) {
    return classRepository.getLecturersInClass(malh);
  }

  async addLecturer(malh: number, magv: number) {
    await this.requireClass(malh);
    if (!(await lecturerRepository.findByMagv(magv))) throw new AppError("Không tìm thấy giảng viên", 404);
    await scheduleService.assertCanJoin(malh, { magv });
    return classRepository.addLecturerToClass(malh, magv);
  }

  async removeLecturer(malh: number, magv: number) {
    await this.requireClass(malh);
    return classRepository.removeLecturerFromClass(malh, magv);
  }

  async getTeachingAssistants(malh: number) {
    return classRepository.getTeachingAssistants(malh);
  }

  async addTeachingAssistant(malh: number, masv: number) {
    await this.requireClass(malh);
    await this.requireStudent(masv);
    return classRepository.addTeachingAssistant(malh, masv);
  }

  async removeTeachingAssistant(malh: number, masv: number) {
    await this.requireClass(malh);
    return classRepository.removeTeachingAssistant(malh, masv);
  }
}

export const classService = new ClassService();
