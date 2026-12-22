import { studentRepository, StudentData } from "../repositories/student.repository.js";
import { classRepository } from "../repositories/class.repository.js";
import { courseRepository, CourseData } from "../repositories/course.repository.js";
import { gradeService } from "./grade.service.js";
import { AppError } from "../utils/response.utils.js";
import { accountRepository } from "../repositories/account.repository.js";
import { parseId, parseStudentInput } from "../utils/profile-input.js";
import { assignmentService } from "./assignment.service.js";
import { assertProcessWeight, classService } from "./class.service.js";
import { scheduleService } from "./schedule.service.js";
import { SessionInput } from "../utils/schedule.utils.js";
import { DEFAULT_PROCESS_WEIGHT, defaultProcessWeight } from "../shared/grading.js";

function validateBirthDate(raw: unknown): string | null {
  if (raw === null || raw === "") return null;
  if (typeof raw !== "string") {
    throw new AppError("Ngày sinh (ngay_sinh) phải có định dạng YYYY-MM-DD", 400);
  }
  const str = raw.trim();
  if (!str) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (!match) {
    throw new AppError("Ngày sinh (ngay_sinh) phải có định dạng YYYY-MM-DD", 400);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day ||
    year < 1950 ||
    parsed.getTime() > Date.now()
  ) {
    throw new AppError("Ngày sinh không hợp lệ hoặc vượt quá ngày hiện tại", 400);
  }
  return str;
}

export class StudentService {
  async getMe(matk: number) {
    return studentRepository.findByMatk(matk);
  }

  /** Hồ sơ đầy đủ của SV hiện tại kèm CPA, điểm hệ 10, tín chỉ tích lũy và xếp loại tính trực tiếp từ bảng điểm. */
  async getMyProfile(matk: number, username?: string) {
    const student = await studentRepository.findByMatk(matk);
    if (!student) return null;
    const cpaSummary = await gradeService.getCpa(student.masv);
    return {
      ...student,
      username: username ?? undefined,
      ngaySinh: student.ngaySinh ?? null,
      ngay_sinh: student.ngaySinh ?? null,
      gioiTinh: student.gioiTinh ?? null,
      gioi_tinh: student.gioiTinh ?? null,
      chuongTrinh: student.chuong_trinh ?? null,
      chuong_trinh: student.chuong_trinh ?? null,
      trangThai: student.trangThai ?? null,
      trang_thai: student.trangThai ?? null,
      cpa: cpaSummary.cpa,
      gpa10: cpaSummary.gpa10,
      totalCredits: cpaSummary.totalCredits,
      totalAccumulatedCredits: cpaSummary.totalAccumulatedCredits,
      failedCredits: cpaSummary.failedCredits,
      standing: cpaSummary.standing,
    };
  }

  async updateMe(matk: number, body: Record<string, unknown>, username?: string) {
    const student = await studentRepository.findByMatk(matk);
    if (!student) {
      throw new AppError("Không tìm thấy hồ sơ sinh viên", 404);
    }

    const safeData: Partial<StudentData> = {};

    if (body.hoten !== undefined) {
      const hoten = typeof body.hoten === "string" ? body.hoten.trim() : "";
      if (!hoten || hoten.length > 255) {
        throw new AppError("Họ và tên không được để trống (tối đa 255 ký tự)", 400);
      }
      safeData.hoten = hoten;
    }

    const rawNgaySinh = body.ngaySinh !== undefined ? body.ngaySinh : body.ngay_sinh;
    if (rawNgaySinh !== undefined) {
      safeData.ngaySinh = validateBirthDate(rawNgaySinh);
    }

    const rawGioiTinh = body.gioiTinh !== undefined ? body.gioiTinh : body.gioi_tinh;
    if (rawGioiTinh !== undefined) {
      if (rawGioiTinh === null || rawGioiTinh === "") {
        safeData.gioiTinh = null;
      } else {
        const gt = String(rawGioiTinh).trim();
        if (gt.length > 15) throw new AppError("Giới tính tối đa 15 ký tự", 400);
        safeData.gioiTinh = gt;
      }
    }

    if (body.email !== undefined) {
      if (body.email === null || String(body.email).trim() === "") {
        safeData.email = null;
      } else {
        const email = String(body.email).trim();
        if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          throw new AppError("Địa chỉ email không đúng định dạng", 400);
        }
        safeData.email = email;
      }
    }

    if (body.khoa !== undefined) {
      if (body.khoa === null || body.khoa === "") {
        safeData.khoa = null;
      } else {
        const khoa = Number(body.khoa);
        if (!Number.isInteger(khoa) || khoa < 1 || khoa > 150) {
          throw new AppError("Khóa (khoa) phải là số nguyên từ 1 đến 150 (ví dụ 66)", 400);
        }
        safeData.khoa = khoa;
      }
    }

    if (body.lop !== undefined) {
      safeData.lop = body.lop === null ? null : String(body.lop).trim().slice(0, 255) || null;
    }

    const rawChuongTrinh = body.chuongTrinh !== undefined ? body.chuongTrinh : body.chuong_trinh;
    if (rawChuongTrinh !== undefined) {
      safeData.chuong_trinh =
        rawChuongTrinh === null ? null : String(rawChuongTrinh).trim().slice(0, 255) || null;
    }

    if (body.truong !== undefined) {
      safeData.truong = body.truong === null ? null : String(body.truong).trim().slice(0, 255) || null;
    }

    const rawTrangThai = body.trangThai !== undefined ? body.trangThai : body.trang_thai;
    if (rawTrangThai !== undefined) {
      safeData.trangThai = rawTrangThai === null ? null : String(rawTrangThai).trim().slice(0, 255) || null;
    }

    if (Object.keys(safeData).length > 0) {
      await studentRepository.update(student.masv, safeData);
    }
    return this.getMyProfile(matk, username);
  }

  async getStudents(filters: { search?: string; khoa?: number; lop?: string; page?: number; limit?: number } = {}) {
    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20));
    const offset = (page - 1) * limit;

    const res = await studentRepository.findAll({ ...filters, limit, offset });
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

  async getStudentByMasv(masv: number) {
    return studentRepository.findByMasv(masv);
  }

  /** Tạo hồ sơ cho một tài khoản SV đã có (tài khoản mới kèm hồ sơ: POST /accounts). */
  async createStudent(body: Record<string, unknown>) {
    const input = parseStudentInput(body, "create");
    const account = await accountRepository.findById(input.matk!);
    if (!account) throw new AppError("Không tìm thấy tài khoản (matk)", 404);
    if (account.role !== "SV") throw new AppError("Tài khoản này không có vai trò SV", 400);
    if (await studentRepository.findByMatk(input.matk!)) {
      throw new AppError("Tài khoản này đã có hồ sơ sinh viên", 409);
    }
    if (await studentRepository.isMasvTaken(input.masv!)) {
      throw new AppError("Mã số sinh viên đã tồn tại trên hệ thống", 409);
    }
    return studentRepository.create(input as StudentData);
  }

  async updateStudent(masv: number, body: Record<string, unknown>) {
    const id = parseId(masv, "Mã số sinh viên (masv)", 8);
    const input = parseStudentInput(body, "update");
    if (Object.keys(input).length === 0) throw new AppError("Không có trường hợp lệ để cập nhật", 400);
    return studentRepository.update(id, input as Partial<StudentData>);
  }

  async deleteStudent(masv: number) {
    return studentRepository.softDelete(parseId(masv, "Mã số sinh viên (masv)", 8));
  }

  /** Kèm cờ cho giao diện biết phần nào dùng chung với sinh viên khác nên không sửa được. */
  async getMyClasses(masv: number, semester?: string) {
    const classes = await studentRepository.getClassesByStudent(masv, semester);
    const shared = await classRepository.findSharedWithOthers(masv, [...new Set(classes.map((c) => c.mahp))]);
    return classes.map((c) => ({
      ...c,
      lopDungChung: shared.malh.has(c.malh),
      hocPhanDungChung: shared.mahp.has(c.mahp),
    }));
  }

  /**
   * Sinh viên tự thêm lớp học phần cá nhân để theo dõi điểm (FR-03):
   * tự tạo học phần nếu chưa có trong danh mục, mở lớp với `trongso_qt`, ghi danh và lưu lịch học (`lichHoc`, tùy chọn).
   */
  async createMyClass(masv: number, body: Record<string, unknown>) {
    const rawMahp = body.mahp ?? body.code;
    const mahp = typeof rawMahp === "string" ? rawMahp.trim().toUpperCase() : "";
    if (!/^[A-Z0-9_-]{2,10}$/.test(mahp)) {
      throw new AppError("Mã học phần (mahp) phải gồm 2..10 ký tự chữ/số", 400);
    }

    const rawTen = body.ten ?? body.name ?? body.tenHocPhan;
    const ten = typeof rawTen === "string" ? rawTen.trim() : "";
    const rawHocKy = body.hocKy ?? body.hoc_ky ?? body.semester;
    const hocKy = rawHocKy !== undefined ? String(rawHocKy).trim() : "20261";
    if (!/^\d{5}$/.test(hocKy)) {
      throw new AppError("hocKy phải gồm 5 chữ số, ví dụ 20261", 400);
    }

    const rawWeight = body.trongsoQt ?? body.trongso_qt ?? body.trongSoQt;

    const rawCredits = body.tinChiDaoTao ?? body.tin_chi_dao_tao ?? body.tinChi ?? body.credits;
    const credits = rawCredits !== undefined ? Number(rawCredits) : 3;
    if (!Number.isInteger(credits) || credits < 1 || credits > 15) {
      throw new AppError("Số tín chỉ phải là số nguyên từ 1 đến 15", 400);
    }

    // Học phần đã có trong danh mục thì xét theo tên và tín chỉ của danh mục
    const existingCourse = await courseRepository.findByMahp(mahp, { includeDeleted: true });
    const active = existingCourse && !existingCourse.deletedAt ? existingCourse : undefined;
    const courseName = active?.ten ?? (ten || existingCourse?.ten);
    const weight = rawWeight !== undefined ? Number(rawWeight) : defaultProcessWeight(courseName);
    assertProcessWeight(weight, active?.tinChiDaoTao ?? credits, courseName);

    const loai = typeof (body.loai ?? body.classType) === "string" ? String(body.loai ?? body.classType).trim() || "LT+BT" : "LT+BT";
    const hinhthucGiangday =
      typeof (body.hinhthucGiangday ?? body.hinhthuc_giangday) === "string"
        ? String(body.hinhthucGiangday ?? body.hinhthuc_giangday).trim() || "Offline"
        : "Offline";

    const mine = await studentRepository.getClassesByStudent(masv, hocKy);
    if (mine.some((c) => c.mahp === mahp && (c.loai || "LT+BT") === loai)) {
      throw new AppError("Đã đăng ký một lớp khác cùng học phần và loại lớp trong học kỳ này", 409);
    }

    // Kiểm tra lịch trước khi ghi, để lỗi trùng giờ không để lại môn học dở dang
    const sessions =
      body.lichHoc === undefined ? [] : await scheduleService.cleanStudentSessions(masv, hocKy, body.lichHoc);

    if (!existingCourse) {
      if (!ten) throw new AppError("Cần nhập tên học phần (ten) khi tạo mã học phần mới", 400);
      const rawTuition = body.tinChiHocPhi ?? body.tin_chi_hoc_phi ?? body.tuitionCredits;
      const tuitionCredits = rawTuition !== undefined && Number.isInteger(Number(rawTuition)) ? Number(rawTuition) : credits;
      await courseRepository.create({
        mahp,
        ten,
        truong: typeof (body.truong ?? body.departmentCode) === "string" ? String(body.truong ?? body.departmentCode).trim() : "Trường CNTT & TT",
        batBuoc: typeof (body.batBuoc ?? body.isCompulsory) === "boolean" ? Boolean(body.batBuoc ?? body.isCompulsory) : true,
        tinChiDaoTao: credits,
        tinChiHocPhi: tuitionCredits,
        phanBo: typeof (body.phanBo ?? body.allocation) === "string" ? String(body.phanBo ?? body.allocation).trim().slice(0, 15) : `${credits}(2-1-0-6)`,
        noiDung: typeof (body.noiDung ?? body.description) === "string" ? String(body.noiDung ?? body.description).trim() : "",
      });
    } else if (existingCourse.deletedAt) {
      // Điểm cũ của sinh viên khác vẫn dùng tên và tín chỉ này nên chỉ khôi phục, không ghi đè
      const shared = (await classRepository.findSharedWithOthers(masv, [mahp])).mahp.has(mahp);
      await courseRepository.update(mahp, {
        deletedAt: null,
        deletedBy: null,
        ...(ten && !shared ? { ten } : {}),
        ...(rawCredits !== undefined && !shared ? { tinChiDaoTao: credits } : {}),
      });
    }

    const rawMalop = body.malop ?? body.classCode;
    const malop =
      rawMalop !== undefined && String(rawMalop).trim() !== ""
        ? String(rawMalop).trim()
        : await classRepository.nextAvailableMalop(hocKy);

    const created = await classService.createClass({
      mahp,
      malop,
      hocKy,
      loai,
      trongsoQt: weight.toFixed(2),
      hinhthucGiangday,
    });
    await studentRepository.registerClass(masv, created!.malh);
    if (sessions.length) await scheduleService.replaceSessions(created!.malh, sessions);
    return classRepository.findByMalh(created!.malh);
  }

  /**
   * Sinh viên cập nhật thông tin lớp mình đang theo học (đặc biệt `trongso_qt`, học kỳ, tín chỉ, tên môn).
   */
  async updateMyClass(masv: number, malh: number, body: Record<string, unknown>) {
    if (!Number.isInteger(malh) || malh <= 0) {
      throw new AppError("Mã lớp (malh) không hợp lệ", 400);
    }
    const current = await classRepository.findByMalh(malh);
    if (!current) throw new AppError("Không tìm thấy lớp học", 404);
    if (!(await classRepository.findIdsByStudent(masv)).includes(malh)) {
      throw new AppError("Bạn không tham gia lớp học này", 403);
    }

    const rawMahp = body.mahp ?? body.code;
    if (rawMahp !== undefined && String(rawMahp).trim().toUpperCase() !== current.mahp) {
      throw new AppError("Không thể đổi học phần của lớp đã tạo", 400);
    }

    const classChanges: Record<string, unknown> = {};
    const rawHocKy = body.hocKy ?? body.hoc_ky ?? body.semester;
    if (rawHocKy !== undefined) classChanges.hocKy = String(rawHocKy).trim();
    const rawWeight = body.trongsoQt ?? body.trongso_qt ?? body.trongSoQt;
    if (rawWeight !== undefined) classChanges.trongsoQt = rawWeight;
    const rawLoai = body.loai ?? body.classType;
    if (rawLoai !== undefined) classChanges.loai = String(rawLoai).trim();
    const rawHinhThuc = body.hinhthucGiangday ?? body.hinhthuc_giangday;
    if (rawHinhThuc !== undefined) classChanges.hinhthucGiangday = String(rawHinhThuc).trim();
    const rawMalop = body.malop ?? body.classCode;
    if (rawMalop !== undefined && String(rawMalop).trim() !== "") classChanges.malop = String(rawMalop).trim();

    const targetHocKy = (classChanges.hocKy as string | undefined) ?? current.hocKy;
    const targetLoai = (classChanges.loai as string | undefined) ?? current.loai ?? "LT+BT";
    if (targetHocKy !== current.hocKy || targetLoai !== (current.loai ?? "LT+BT")) {
      const mine = await studentRepository.getClassesByStudent(masv, targetHocKy);
      if (mine.some((c) => c.malh !== malh && c.mahp === current.mahp && (c.loai || "LT+BT") === targetLoai)) {
        throw new AppError("Đã đăng ký một lớp khác cùng học phần và loại lớp trong học kỳ này", 409);
      }
    }

    const newCredits = body.tinChiDaoTao ?? body.tin_chi_dao_tao ?? body.tinChi ?? body.credits;
    const newName = body.ten ?? body.name ?? body.tenHocPhan;
    const credits = Number(newCredits ?? current.tinChi ?? 3);
    const courseName = typeof newName === "string" && newName.trim() ? newName.trim() : current.tenHocPhan;
    const nextWeight = rawWeight ?? current.trongsoQt ?? DEFAULT_PROCESS_WEIGHT;
    // Chỉ xét khi có thay đổi liên quan, để lớp cũ vẫn sửa được các trường khác
    if (
      Number(nextWeight) !== Number(current.trongsoQt) ||
      credits !== Number(current.tinChi ?? 3) ||
      courseName !== current.tenHocPhan
    ) {
      assertProcessWeight(nextWeight, credits, courseName);
    }

    const shared = await classRepository.findSharedWithOthers(masv, [current.mahp]);
    const isOnlyStudent = !shared.malh.has(malh);
    const same = (a: unknown, b: unknown) => String(a ?? "").trim() === String(b ?? "").trim();
    if (!isOnlyStudent) {
      const changed = Object.entries(classChanges).some(([field, value]) =>
        field === "trongsoQt" ? Number(value) !== Number(current.trongsoQt) : !same(value, current[field as keyof typeof current]),
      );
      if (changed) {
        throw new AppError("Lớp này có sinh viên khác nên bạn không thể sửa học kỳ, trọng số hay thông tin lớp", 403);
      }
      for (const field of Object.keys(classChanges)) delete classChanges[field];
    }
    let sessions: SessionInput[] | undefined;
    if (body.lichHoc !== undefined) {
      if (!isOnlyStudent) {
        throw new AppError("Lớp này có sinh viên khác nên bạn không thể sửa lịch học", 403);
      }
      sessions = await scheduleService.cleanStudentSessions(masv, targetHocKy, body.lichHoc, malh);
    } else if (isOnlyStudent && targetHocKy !== current.hocKy) {
      await scheduleService.assertStudentFree(masv, targetHocKy, await scheduleService.getClassSchedule(malh), malh);
    }

    const courseChanges: Partial<CourseData> = {};
    const rawTen = body.ten ?? body.name ?? body.tenHocPhan;
    if (typeof rawTen === "string" && rawTen.trim()) courseChanges.ten = rawTen.trim();
    const rawCredits = body.tinChiDaoTao ?? body.tin_chi_dao_tao ?? body.tinChi ?? body.credits;
    if (rawCredits !== undefined) {
      const credits = Number(rawCredits);
      if (!Number.isInteger(credits) || credits < 1 || credits > 15) {
        throw new AppError("Số tín chỉ phải là số nguyên từ 1 đến 15", 400);
      }
      courseChanges.tinChiDaoTao = credits;
    }
    const rawTuition = body.tinChiHocPhi ?? body.tin_chi_hoc_phi ?? body.tuitionCredits;
    if (rawTuition !== undefined && Number.isInteger(Number(rawTuition))) {
      courseChanges.tinChiHocPhi = Number(rawTuition);
    }
    const rawTruong = body.truong ?? body.departmentCode;
    if (typeof rawTruong === "string" && rawTruong.trim()) courseChanges.truong = rawTruong.trim();
    const rawBatBuoc = body.batBuoc ?? body.isCompulsory;
    if (typeof rawBatBuoc === "boolean") courseChanges.batBuoc = rawBatBuoc;
    const rawPhanBo = body.phanBo ?? body.allocation;
    if (typeof rawPhanBo === "string" && rawPhanBo.trim()) courseChanges.phanBo = rawPhanBo.trim().slice(0, 15);
    const rawNoiDung = body.noiDung ?? body.description;
    if (typeof rawNoiDung === "string") courseChanges.noiDung = rawNoiDung.trim();

    // Tên, tín chỉ... thuộc danh mục học phần: ảnh hưởng mọi lớp cùng mã. Xét trước khi ghi bất cứ thứ gì.
    if (shared.mahp.has(current.mahp)) {
      const course = await courseRepository.findByMahp(current.mahp, { includeDeleted: true });
      if (Object.entries(courseChanges).some(([field, value]) => !same(value, course?.[field as keyof typeof course]))) {
        throw new AppError("Học phần này có sinh viên khác đang dùng nên bạn không thể sửa tên, tín chỉ hay thông tin chung", 403);
      }
      for (const field of Object.keys(courseChanges)) delete courseChanges[field as keyof CourseData];
    }

    if (Object.keys(classChanges).length > 0) {
      await classService.updateClass(malh, classChanges, { checkMove: false, checkWeight: false });
    }
    if (Object.keys(courseChanges).length > 0) {
      await courseRepository.update(current.mahp, courseChanges);
    }
    if (sessions) await scheduleService.replaceSessions(malh, sessions);

    return classRepository.findByMalh(malh);
  }

  async unregisterClass(masv: number, malh: number) {
    return classService.removeStudent(malh, masv);
  }

  async getGpa(masv: number, semester?: string) {
    if (semester && semester !== "all" && !/^\d{5}$/.test(semester)) {
      throw new AppError("semester phải có dạng 5 chữ số, ví dụ 20261", 400);
    }
    return gradeService.getGpa(masv, semester === "all" ? undefined : semester);
  }

  async getCpa(masv: number) {
    return gradeService.getCpa(masv);
  }

  async getStats(masv: number) {
    const classes = await studentRepository.getClassesByStudent(masv);
    const cpa = await gradeService.getCpa(masv);

    const totalCourses = classes.length;
    const activeCourses = classes.length;
    const totalCredits = cpa.totalCredits || classes.reduce((sum, c) => sum + (Number(c.tinChi) || 3), 0);
    const completedCredits = cpa.totalAccumulatedCredits;

    const student = await studentRepository.findByMasv(masv);
    let myAssignments: { status: string; isUrgent: boolean; isOverdue: boolean }[] = [];
    if (student) {
      try {
        myAssignments = await assignmentService.listForStudent({ matk: student.matk, masv });
      } catch {
        myAssignments = [];
      }
    }

    const totalAssignments = myAssignments.length;
    const completedAssignments = myAssignments.filter((a) => a.status === "completed").length;
    const pendingAssignments = totalAssignments - completedAssignments;
    const urgentDeadlinesCount = myAssignments.filter((a) => a.status !== "completed" && (a.isUrgent || a.isOverdue)).length;

    return {
      totalCourses,
      activeCourses,
      totalCredits,
      completedCredits,
      overallGpa10: cpa.gpa10,
      overallGpa4: cpa.cpa,
      totalAssignments,
      pendingAssignments,
      completedAssignments,
      urgentDeadlinesCount,
    };
  }
}

export const studentService = new StudentService();

