import { Response } from "express";
import { assignmentService } from "../services/assignment.service.js";
import { AuthenticatedRequest } from "../types/auth.types.js";
import { sendSuccess, sendError } from "../utils/response.utils.js";

type Handler = (req: AuthenticatedRequest, res: Response) => Promise<void>;

const handle = (fn: Handler): Handler => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err: any) {
    sendError(res, err.statusCode || 500, err.message, err.details);
  }
};

export class AssignmentController {
  getAllAssignments = handle(async (req, res) => {
    const caller = await assignmentService.resolveStudent(req.user!.matk);
    const malh = req.query.malh !== undefined && req.query.malh !== "" ? Number(req.query.malh) : undefined;
    const search = req.query.search ? String(req.query.search) : undefined;
    const status = req.query.status ? String(req.query.status) : undefined;
    const priority = req.query.priority ? String(req.query.priority) : undefined;
    const overdue = req.query.overdue === "true";
    const data = await assignmentService.listForStudent(caller, { malh, search, status, priority, overdue });
    sendSuccess(res, data, "Lấy danh sách bài tập thành công");
  });

  getAssignmentsByClass = handle(async (req, res) => {
    const caller = await assignmentService.resolveStudent(req.user!.matk);
    const data = await assignmentService.listByClassForStudent(caller, req.params.malh);
    sendSuccess(res, data, "Lấy danh sách bài tập theo lớp thành công");
  });

  getAssignmentById = handle(async (req, res) => {
    const caller = await assignmentService.resolveStudent(req.user!.matk);
    const data = await assignmentService.getByIdForStudent(caller, req.params.mabt);
    sendSuccess(res, data, "Lấy chi tiết bài tập thành công");
  });

  createAssignment = handle(async (req, res) => {
    const caller = await assignmentService.resolveStudent(req.user!.matk);
    const data = await assignmentService.createForStudent(caller, req.body || {}, req.params.malh);
    sendSuccess(res, data, "Tạo bài tập thành công", 201);
  });

  updateAssignment = handle(async (req, res) => {
    const caller = await assignmentService.resolveStudent(req.user!.matk);
    const data = await assignmentService.updateForStudent(caller, req.params.mabt, req.body || {});
    sendSuccess(res, data, "Cập nhật bài tập thành công");
  });

  updateStatus = handle(async (req, res) => {
    const caller = await assignmentService.resolveStudent(req.user!.matk);
    const data = await assignmentService.updatePersonalProgress(caller, req.params.mabt, req.body || {}, false);
    sendSuccess(res, data, "Cập nhật tiến độ bài tập thành công");
  });

  toggleStatus = handle(async (req, res) => {
    const caller = await assignmentService.resolveStudent(req.user!.matk);
    const data = await assignmentService.updatePersonalProgress(caller, req.params.mabt, req.body || {}, true);
    sendSuccess(res, data, "Cập nhật trạng thái bài tập thành công");
  });

  deleteAssignment = handle(async (req, res) => {
    const caller = await assignmentService.resolveStudent(req.user!.matk);
    await assignmentService.deleteForStudent(caller, req.params.mabt);
    sendSuccess(res, { mabt: Number(req.params.mabt) }, "Xóa bài tập thành công");
  });

  getGroups = handle(async (req, res) => {
    const caller = await assignmentService.resolveStudent(req.user!.matk);
    const data = await assignmentService.getGroups(caller, req.params.mabt);
    sendSuccess(res, data, "Lấy danh sách nhóm thành công");
  });

  getGroupById = handle(async (req, res) => {
    const caller = await assignmentService.resolveStudent(req.user!.matk);
    const data = await assignmentService.getGroupById(caller, req.params.manhom);
    sendSuccess(res, data, "Lấy chi tiết nhóm thành công");
  });

  createGroup = handle(async (req, res) => {
    const caller = await assignmentService.resolveStudent(req.user!.matk);
    const data = await assignmentService.createGroup(caller, req.params.mabt, req.body || {});
    sendSuccess(res, data, "Tạo nhóm thành công", 201);
  });

  updateGroup = handle(async (req, res) => {
    const caller = await assignmentService.resolveStudent(req.user!.matk);
    const data = await assignmentService.updateGroup(caller, req.params.manhom, req.body || {});
    sendSuccess(res, data, "Cập nhật nhóm thành công");
  });

  deleteGroup = handle(async (req, res) => {
    const caller = await assignmentService.resolveStudent(req.user!.matk);
    await assignmentService.deleteGroup(caller, req.params.manhom);
    sendSuccess(res, { manhom: Number(req.params.manhom) }, "Xóa nhóm thành công");
  });

  getGroupMembers = handle(async (req, res) => {
    const caller = await assignmentService.resolveStudent(req.user!.matk);
    const data = await assignmentService.getGroupMembers(caller, req.params.manhom);
    sendSuccess(res, data, "Lấy danh sách thành viên nhóm thành công");
  });

  addMember = handle(async (req, res) => {
    const caller = await assignmentService.resolveStudent(req.user!.matk);
    const data = await assignmentService.addMember(caller, req.params.manhom, req.params.masv);
    sendSuccess(res, data, "Tham gia nhóm thành công");
  });

  removeMember = handle(async (req, res) => {
    const caller = await assignmentService.resolveStudent(req.user!.matk);
    const data = await assignmentService.removeMember(caller, req.params.manhom, req.params.masv);
    sendSuccess(res, data, "Rời khỏi nhóm thành công");
  });
}

export const assignmentController = new AssignmentController();
