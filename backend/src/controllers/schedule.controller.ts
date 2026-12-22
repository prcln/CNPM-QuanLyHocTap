import { Request, Response } from "express";
import { scheduleService } from "../services/schedule.service.js";
import { studentService } from "../services/student.service.js";
import { lecturerService } from "../services/lecturer.service.js";
import { AuthenticatedRequest } from "../types/auth.types.js";
import { AppError, sendSuccess } from "../utils/response.utils.js";

const semesterOf = (req: Request) => (req.query.semester ? String(req.query.semester) : undefined);

// Express 5 tự chuyển lỗi từ hàm async sang errorHandler
export class ScheduleController {
  async getMySchedule(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { matk, role } = req.user!;
    if (role === "SV") {
      const student = await studentService.getMe(matk);
      if (!student) throw new AppError("Không tìm thấy hồ sơ sinh viên", 404);
      const data = await scheduleService.getStudentSchedule(student.masv, semesterOf(req));
      sendSuccess(res, data, "Lấy thời khóa biểu sinh viên thành công");
      return;
    }
    const lecturer = await lecturerService.getMe(matk);
    if (!lecturer) throw new AppError("Không tìm thấy hồ sơ giảng viên", 404);
    const data = await scheduleService.getLecturerSchedule(lecturer.magv, semesterOf(req));
    sendSuccess(res, data, "Lấy lịch giảng dạy thành công");
  }

  async getStudentSchedule(req: Request, res: Response): Promise<void> {
    const data = await scheduleService.getStudentSchedule(Number(req.params.masv), semesterOf(req));
    sendSuccess(res, data, "Lấy thời khóa biểu sinh viên thành công");
  }

  async getLecturerSchedule(req: Request, res: Response): Promise<void> {
    const data = await scheduleService.getLecturerSchedule(Number(req.params.magv), semesterOf(req));
    sendSuccess(res, data, "Lấy lịch giảng dạy thành công");
  }

  async getClassSchedule(req: Request, res: Response): Promise<void> {
    sendSuccess(res, await scheduleService.getClassSchedule(Number(req.params.malh)), "Lấy lịch học của lớp thành công");
  }

  async getSchedules(req: AuthenticatedRequest, res: Response): Promise<void> {
    const data = await scheduleService.getVisible(req.user!, semesterOf(req));
    sendSuccess(res, data, "Lấy danh sách lịch học thành công");
  }

  async getScheduleById(req: AuthenticatedRequest, res: Response): Promise<void> {
    const data = await scheduleService.getById(req.user!, Number(req.params.malichhoc));
    sendSuccess(res, data, "Lấy chi tiết lịch học thành công");
  }

  async createSchedule(req: Request, res: Response): Promise<void> {
    const data = await scheduleService.create(Number(req.params.malh), req.body ?? {});
    sendSuccess(res, data, "Tạo lịch học thành công", 201);
  }

  async updateSchedule(req: Request, res: Response): Promise<void> {
    const data = await scheduleService.update(Number(req.params.malichhoc), req.body ?? {});
    sendSuccess(res, data, "Cập nhật lịch học thành công");
  }

  async deleteSchedule(req: Request, res: Response): Promise<void> {
    const malichhoc = Number(req.params.malichhoc);
    await scheduleService.remove(malichhoc);
    sendSuccess(res, { malichhoc }, "Xóa lịch học thành công");
  }

  async getSemesters(_req: Request, res: Response): Promise<void> {
    sendSuccess(res, await scheduleService.getSemesters(), "Lấy danh sách học kỳ thành công");
  }

  async saveSemester(req: Request, res: Response): Promise<void> {
    const data = await scheduleService.saveSemester(String(req.params.hocKy), req.body ?? {});
    sendSuccess(res, data, "Lưu học kỳ thành công");
  }
}

export const scheduleController = new ScheduleController();
