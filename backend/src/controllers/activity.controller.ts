import { Response } from "express";
import { activityService } from "../services/activity.service.js";
import { studentService } from "../services/student.service.js";
import { AuthenticatedRequest } from "../types/auth.types.js";
import { AppError, sendSuccess, sendError } from "../utils/response.utils.js";

/** MSSV luôn lấy từ token, không bao giờ từ client và không có giá trị mặc định. */
async function requireMasv(req: AuthenticatedRequest): Promise<number> {
  const student = await studentService.getMe(req.user!.matk);
  if (!student) throw new AppError("Không tìm thấy hồ sơ sinh viên", 404);
  return student.masv;
}

export class ActivityController {
  async getActivities(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const masv = req.user!.role === "SV" ? await requireMasv(req) : undefined;
      const data = await activityService.getActivities(masv, {
        category: req.query.category as string | undefined,
        registeredOnly: req.query.registeredOnly === "true",
        missingOnly: req.query.missingOnly === "true",
      });
      sendSuccess(res, data, "Lấy danh sách hoạt động ngoại khóa thành công");
    } catch (err: any) {
      sendError(res, err.statusCode || 500, err.message, err.details);
    }
  }

  async toggleRegister(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const data = await activityService.toggleRegister(await requireMasv(req), String(req.params.id));
      sendSuccess(res, data, "Cập nhật đăng ký hoạt động thành công");
    } catch (err: any) {
      sendError(res, err.statusCode || 500, err.message, err.details);
    }
  }

  async attend(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const data = await activityService.attend(await requireMasv(req), String(req.params.id), req.user!.matk);
      sendSuccess(res, data, "Đã ghi nhận tham gia hoạt động");
    } catch (err: any) {
      sendError(res, err.statusCode || 500, err.message, err.details);
    }
  }

  async createActivity(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const data = await activityService.createActivity(req.body, req.user!);
      sendSuccess(res, data, "Tạo hoạt động ngoại khóa thành công", 201);
    } catch (err: any) {
      sendError(res, err.statusCode || 500, err.message, err.details);
    }
  }

  async updateActivity(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const data = await activityService.updateActivity(String(req.params.id), req.body, req.user!);
      sendSuccess(res, data, "Cập nhật hoạt động thành công");
    } catch (err: any) {
      sendError(res, err.statusCode || 500, err.message, err.details);
    }
  }

  async deleteActivity(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      await activityService.deleteActivity(String(req.params.id), req.user!);
      sendSuccess(res, null, "Xóa hoạt động thành công");
    } catch (err: any) {
      sendError(res, err.statusCode || 500, err.message, err.details);
    }
  }

  async getDrlSummary(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const semester = req.query.semester;
      if (semester !== undefined && !(typeof semester === "string" && /^\d{4}[123]$/.test(semester))) {
        throw new AppError("Mã học kỳ không hợp lệ (ví dụ: 20261)", 400);
      }
      const data = await activityService.getDrlSummary(await requireMasv(req), semester);
      sendSuccess(res, data, "Lấy bảng tổng hợp điểm rèn luyện thành công");
    } catch (err: any) {
      sendError(res, err.statusCode || 500, err.message, err.details);
    }
  }
}

export const activityController = new ActivityController();
