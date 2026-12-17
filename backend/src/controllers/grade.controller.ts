import { Response } from "express";
import { gradeService } from "../services/grade.service.js";
import { studentService } from "../services/student.service.js";
import { AuthenticatedRequest } from "../types/auth.types.js";
import { sendSuccess, sendError, AppError } from "../utils/response.utils.js";

type Handler = (req: AuthenticatedRequest, res: Response) => Promise<void>;

/** Gom xử lý lỗi: AppError giữ nguyên mã trạng thái, còn lại là 500. */
const handle = (fn: Handler): Handler => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err: any) {
    sendError(res, err.statusCode || 500, err.message, err.details);
  }
};

async function requireStudent(req: AuthenticatedRequest) {
  const profile = await studentService.getMe(req.user!.matk);
  if (!profile) throw new AppError("Không tìm thấy hồ sơ sinh viên", 404);
  return profile.masv;
}

/** Chấp nhận cả diemQt lẫn diem_qt; giữ nguyên null (xóa trắng đầu điểm). */
const readScores = (body: any = {}) => ({
  diemQt: body.diemQt !== undefined ? body.diemQt : body.diem_qt,
  diemCk: body.diemCk !== undefined ? body.diemCk : body.diem_ck,
});

export class GradeController {
  getMyGrades = handle(async (req, res) => {
    const data = await gradeService.getStudentGrades(await requireStudent(req));
    sendSuccess(res, data, "Lấy bảng điểm thành công");
  });

  simulateMyGrades = handle(async (req, res) => {
    const { semester, hypotheticalGrades } = req.body || {};
    const data = await gradeService.simulateStudentGrades(await requireStudent(req), {
      semester,
      hypotheticalGrades: Array.isArray(hypotheticalGrades) ? hypotheticalGrades : [],
    });
    sendSuccess(res, data, "Tính toán điểm giả định thành công (không lưu vào bảng điểm thật)");
  });

  getMyGradeInClass = handle(async (req, res) => {
    const data = await gradeService.getStudentGradeInClass(Number(req.params.malh), await requireStudent(req));
    if (!data) throw new AppError("Chưa có điểm cho lớp học này", 404);
    sendSuccess(res, data, "Lấy điểm lớp học thành công");
  });

  // Sinh viên tự ghi điểm: masv luôn lấy từ token, không nhận từ client
  upsertMyGradeInClass = handle(async (req, res) => {
    const masv = await requireStudent(req);
    const data = await gradeService.upsertGrade({ malh: Number(req.params.malh), masv, ...readScores(req.body) });
    sendSuccess(res, data, "Cập nhật điểm thành công");
  });

  deleteMyGradeInClass = handle(async (req, res) => {
    const masv = await requireStudent(req);
    const malh = Number(req.params.malh);
    await gradeService.deleteGrade(malh, masv);
    sendSuccess(res, { malh, masv }, "Xóa điểm thành công");
  });
}

export const gradeController = new GradeController();
