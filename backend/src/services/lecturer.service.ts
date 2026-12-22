import { lecturerRepository, LecturerData } from "../repositories/lecturer.repository.js";
import { accountRepository } from "../repositories/account.repository.js";
import { AppError } from "../utils/response.utils.js";
import { parseId, parseLecturerInput } from "../utils/profile-input.js";

export class LecturerService {
  async getMe(matk: number) {
    return lecturerRepository.findByMatk(matk);
  }

  async updateMe(matk: number, data: { email?: string; truong?: string }) {
    const lecturer = await lecturerRepository.findByMatk(matk);
    if (!lecturer) {
      const err: any = new Error("Không tìm thấy hồ sơ giảng viên");
      err.statusCode = 404;
      throw err;
    }
    const safeData: Partial<LecturerData> = {};
    if (data.email !== undefined) safeData.email = data.email;
    if (data.truong !== undefined) safeData.truong = data.truong;
    return lecturerRepository.update(lecturer.magv, safeData);
  }

  async getLecturers(filters: { search?: string; page?: number; limit?: number } = {}) {
    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20));
    const offset = (page - 1) * limit;

    const res = await lecturerRepository.findAll({ search: filters.search, limit, offset });
    return {
      items: res.items,
      pagination: {
        total: res.total,
        page,
        limit,
        totalPages: Math.ceil(res.total / limit),
      },
    };
  }

  async getLecturerByMagv(magv: number) {
    return lecturerRepository.findByMagv(magv);
  }

  /** Tạo hồ sơ cho một tài khoản GV đã có (tài khoản mới kèm hồ sơ: POST /accounts). */
  async createLecturer(body: Record<string, unknown>) {
    const input = parseLecturerInput(body, "create");
    const account = await accountRepository.findById(input.matk!);
    if (!account) throw new AppError("Không tìm thấy tài khoản (matk)", 404);
    if (account.role !== "GV") throw new AppError("Tài khoản này không có vai trò GV", 400);
    if (await lecturerRepository.findByMatk(input.matk!)) {
      throw new AppError("Tài khoản này đã có hồ sơ giảng viên", 409);
    }
    if (await lecturerRepository.findByMagv(input.magv!)) {
      throw new AppError("Mã giảng viên đã tồn tại trên hệ thống", 409);
    }
    return lecturerRepository.create(input as LecturerData);
  }

  async updateLecturer(magv: number, body: Record<string, unknown>) {
    const id = parseId(magv, "Mã giảng viên (magv)");
    const input = parseLecturerInput(body, "update");
    if (Object.keys(input).length === 0) throw new AppError("Không có trường hợp lệ để cập nhật", 400);
    return lecturerRepository.update(id, input as Partial<LecturerData>);
  }

  async deleteLecturer(magv: number) {
    return lecturerRepository.softDelete(parseId(magv, "Mã giảng viên (magv)"));
  }

  async getMyClasses(magv: number, semester?: string) {
    return lecturerRepository.getClassesByLecturer(magv, semester);
  }
}

export const lecturerService = new LecturerService();

