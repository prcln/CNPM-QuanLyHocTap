import { studentRepository, StudentData } from "../repositories/student.repository.js";
import { accountRepository } from "../repositories/account.repository.js";
import { gradeRepository } from "../repositories/grade.repository.js";
import { assignmentRepository } from "../repositories/assignment.repository.js";
import { classService } from "./class.service.js";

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

  async createStudent(data: any) {
    if (!data.masv || isNaN(Number(data.masv)) || !data.matk || isNaN(Number(data.matk))) {
      const err: any = new Error("Dữ liệu thiếu trường bắt buộc masv hoặc matk");
      err.statusCode = 400;
      throw err;
    }

    if (!data.hoten || typeof data.hoten !== "string" || !data.hoten.trim()) {
      const err: any = new Error("Họ tên sinh viên không được để trống");
      err.statusCode = 400;
      throw err;
    }

    const masv = Number(data.masv);
    const matk = Number(data.matk);

    const isTaken = await studentRepository.isMasvTaken(masv);
    if (isTaken) {
      const err: any = new Error("Mã sinh viên đã tồn tại");
      err.statusCode = 409;
      throw err;
    }

    const account = await accountRepository.findById(matk);
    if (!account) {
      const err: any = new Error("Tài khoản (matk) không tồn tại");
      err.statusCode = 400;
      throw err;
    }

    const existingStudent = await studentRepository.findByMatk(matk);
    if (existingStudent) {
      const err: any = new Error("Tài khoản đã được liên kết với một hồ sơ sinh viên khác");
      err.statusCode = 409;
      throw err;
    }

    const safeData: StudentData = {
      masv,
      matk,
      hoten: data.hoten.trim(),
      gioiTinh: data.gioiTinh ?? null,
      email: data.email ?? null,
      chuong_trinh: data.chuong_trinh ?? null,
      truong: data.truong ?? null,
      lop: data.lop ?? null,
      khoa: data.khoa ? Number(data.khoa) : null,
      trangThai: data.trangThai ?? "Học",
      cpa: data.cpa ?? null,
    };

    return studentRepository.create(safeData);
  }

  async updateStudent(masv: number, data: any) {
    const existing = await studentRepository.findByMasv(masv);
    if (!existing) {
      return null;
    }

    const safeData: Partial<StudentData> = {};
    if (data.hoten !== undefined) safeData.hoten = String(data.hoten).trim();
    if (data.gioiTinh !== undefined) safeData.gioiTinh = data.gioiTinh;
    if (data.email !== undefined) safeData.email = data.email;
    if (data.chuong_trinh !== undefined) safeData.chuong_trinh = data.chuong_trinh;
    if (data.truong !== undefined) safeData.truong = data.truong;
    if (data.lop !== undefined) safeData.lop = data.lop;
    if (data.khoa !== undefined) safeData.khoa = Number(data.khoa);
    if (data.trangThai !== undefined) safeData.trangThai = data.trangThai;
    if (data.cpa !== undefined) safeData.cpa = String(data.cpa);

    return studentRepository.update(masv, safeData);
  }

  async deleteStudent(masv: number) {
    return studentRepository.softDelete(masv);
  }

  async getMyClasses(masv: number, semester?: string) {
    return studentRepository.getClassesByStudent(masv, semester);
  }

  async registerClass(masv: number, malh: number) {
    return classService.addStudent(malh, masv);
  }

  async unregisterClass(masv: number, malh: number) {
    return classService.removeStudent(malh, masv);
  }

  async getGpa(masv: number, semester?: string) {
    const allGrades = await gradeRepository.getGradesByStudent(masv);
    const grades = semester && semester !== "all"
      ? allGrades.filter((g) => !g.hocKy || g.hocKy === semester)
      : allGrades;
    if (grades.length === 0) return { semester: semester || "20261", gpa10: 0, gpa4: 0, totalCredits: 0 };

    let totalCredits = 0;
    let weighted10 = 0;
    let weighted4 = 0;

    for (const g of grades) {
      const credits = Number(g.tinChi || 3);
      const qt = Number(g.diemQt || 0);
      const ck = Number(g.diemCk || 0);
      const wQt = Number(g.trongsoQt || 0.4);
      const score10 = Math.round((qt * wQt + ck * (1 - wQt)) * 10) / 10;

      let score4 = 0;
      if (ck < 3.0) score4 = 0;
      else if (score10 >= 9.0) score4 = 4.0;
      else if (score10 >= 8.5) score4 = 3.7;
      else if (score10 >= 8.0) score4 = 3.5;
      else if (score10 >= 7.0) score4 = 3.0;
      else if (score10 >= 6.5) score4 = 2.5;
      else if (score10 >= 5.5) score4 = 2.0;
      else if (score10 >= 5.0) score4 = 1.5;
      else if (score10 >= 4.0) score4 = 1.0;

      totalCredits += credits;
      weighted10 += score10 * credits;
      weighted4 += score4 * credits;
    }

    const gpa10 = totalCredits > 0 ? Math.round((weighted10 / totalCredits) * 100) / 100 : 0;
    const gpa4 = totalCredits > 0 ? Math.round((weighted4 / totalCredits) * 100) / 100 : 0;

    return {
      semester: semester || "20261",
      gpa10,
      gpa4,
      totalCredits,
    };
  }

  async getCpa(masv: number) {
    const student = await studentRepository.findByMasv(masv);
    const gpaRes = await this.getGpa(masv);
    return {
      masv,
      cpa: student?.cpa ? Number(student.cpa) : gpaRes.gpa4,
      totalAccumulatedCredits: gpaRes.totalCredits,
      standing: gpaRes.gpa4 >= 3.6 ? "Xuất sắc" : gpaRes.gpa4 >= 3.2 ? "Giỏi" : gpaRes.gpa4 >= 2.5 ? "Khá" : "Trung bình",
    };
  }

  async getStats(masv: number) {
    const classes = await studentRepository.getClassesByStudent(masv);
    const grades = await gradeRepository.getGradesByStudent(masv);
    const gpaRes = await this.getGpa(masv);

    const totalCourses = classes.length;
    const activeCourses = classes.length;
    const totalCredits = gpaRes.totalCredits || classes.reduce((sum, c) => sum + (Number(c.tinChi) || 3), 0);

    let completedCredits = 0;
    for (const g of grades) {
      const credits = Number(g.tinChi || 3);
      const qt = Number(g.diemQt || 0);
      const ck = Number(g.diemCk || 0);
      const wQt = Number(g.trongsoQt || 0.4);
      const score10 = Math.round((qt * wQt + ck * (1 - wQt)) * 10) / 10;
      if (score10 >= 4.0 && ck >= 3.0) {
        completedCredits += credits;
      }
    }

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
      overallGpa10: gpaRes.gpa10,
      overallGpa4: gpaRes.gpa4,
      totalAssignments,
      pendingAssignments,
      completedAssignments,
      urgentDeadlinesCount,
    };
  }
}

export const studentService = new StudentService();

