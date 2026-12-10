import { studentRepository, StudentData } from "../repositories/student.repository.js";
import { classRepository } from "../repositories/class.repository.js";
import { courseRepository, CourseData } from "../repositories/course.repository.js";
import { gradeService } from "./grade.service.js";
import { AppError } from "../utils/response.utils.js";
import { assignmentRepository } from "../repositories/assignment.repository.js";
import { classService } from "./class.service.js";
import { DEFAULT_PROCESS_WEIGHT } from "../shared/grading.js";

export class StudentService {
  async getMe(matk: number) {
    return studentRepository.findByMatk(matk);
  }

  async updateMe(matk: number, data: { email?: string; chuong_trinh?: string; lop?: string }) {
    const student = await studentRepository.findByMatk(matk);
    if (!student) {
      const err: any = new Error("Không tìm thấy hồ sơ sinh viên");
      err.statusCode = 404;
      throw err;
    }
    const safeData: Partial<StudentData> = {};
    if (data.email !== undefined) safeData.email = data.email;
    if (data.chuong_trinh !== undefined) safeData.chuong_trinh = data.chuong_trinh;
    if (data.lop !== undefined) safeData.lop = data.lop;
    return studentRepository.update(student.masv, safeData);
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

  async createStudent(data: StudentData) {
    return studentRepository.create(data);
  }

  async updateStudent(masv: number, data: Partial<StudentData>) {
    return studentRepository.update(masv, data);
  }

  async deleteStudent(masv: number) {
    return studentRepository.softDelete(masv);
  }

  async getMyClasses(masv: number, semester?: string) {
    return studentRepository.getClassesByStudent(masv, semester);
  }

  /**
   * Sinh viên tự thêm lớp học phần cá nhân để theo dõi điểm (FR-03):
   * tự tạo học phần nếu chưa có trong danh mục, mở lớp với `trongso_qt` và ghi danh ngay.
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
    const weight = rawWeight !== undefined ? Number(rawWeight) : DEFAULT_PROCESS_WEIGHT;
    if (!Number.isFinite(weight) || weight < 0 || weight > 1) {
      throw new AppError("trongsoQt phải nằm trong khoảng 0 đến 1", 400);
    }

    const rawCredits = body.tinChiDaoTao ?? body.tin_chi_dao_tao ?? body.tinChi ?? body.credits;
    const credits = rawCredits !== undefined ? Number(rawCredits) : 3;
    if (!Number.isInteger(credits) || credits < 1 || credits > 15) {
      throw new AppError("Số tín chỉ phải là số nguyên từ 1 đến 15", 400);
    }

    const loai = typeof (body.loai ?? body.classType) === "string" ? String(body.loai ?? body.classType).trim() || "LT+BT" : "LT+BT";
    const hinhthucGiangday =
      typeof (body.hinhthucGiangday ?? body.hinhthuc_giangday) === "string"
        ? String(body.hinhthucGiangday ?? body.hinhthuc_giangday).trim() || "Offline"
        : "Offline";

    const mine = await studentRepository.getClassesByStudent(masv, hocKy);
    if (mine.some((c) => c.mahp === mahp && (c.loai || "LT+BT") === loai)) {
      throw new AppError("Đã đăng ký một lớp khác cùng học phần và loại lớp trong học kỳ này", 409);
    }

    const existingCourse = await courseRepository.findByMahp(mahp, { includeDeleted: true });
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
      await courseRepository.update(mahp, {
        deletedAt: null,
        deletedBy: null,
        ...(ten ? { ten } : {}),
        ...(rawCredits !== undefined ? { tinChiDaoTao: credits } : {}),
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

    if (Object.keys(classChanges).length > 0) {
      await classService.updateClass(malh, classChanges);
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

    if (Object.keys(courseChanges).length > 0) {
      await courseRepository.update(current.mahp, courseChanges);
    }

    return classRepository.findByMalh(malh);
  }

  async registerClass(masv: number, malh: number) {
    return classService.addStudent(malh, masv);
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

    const classIds = classes.map((c) => c.malh);
    let allAssignments: any[] = [];
    try {
      allAssignments = await assignmentRepository.getAll();
    } catch {
      allAssignments = [];
    }

    const myAssignments = allAssignments.filter(
      (a) => classIds.includes(Number(a.malh))
    );
    const totalAssignments = myAssignments.length;
    const completedAssignments = myAssignments.filter((a) => a.status === "completed").length;
    const pendingAssignments = totalAssignments - completedAssignments;

    const now = Date.now();
    const threeDaysMs = 3 * 86400000;
    const urgentDeadlinesCount = myAssignments.filter((a) => {
      if (a.status === "completed") return false;
      const dl = a.deadline ? new Date(a.deadline).getTime() : a.dueDate ? new Date(a.dueDate).getTime() : 0;
      return dl > now && dl - now <= threeDaysMs;
    }).length;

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

