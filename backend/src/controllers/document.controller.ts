import { Response } from "express";
import { documentService } from "../services/document.service.js";
import { AuthenticatedRequest } from "../types/auth.types.js";
import { sendSuccess } from "../utils/response.utils.js";

// Express 5 tự chuyển lỗi từ hàm async sang errorHandler
export const documentController = {
  async list(req: AuthenticatedRequest, res: Response) {
    const data = await documentService.list(req.user!, {
      search: req.query.search ? String(req.query.search) : undefined,
      malh: req.query.malh ? Number(req.query.malh) : undefined,
      matm: req.query.matm === "none" ? null : req.query.matm ? Number(req.query.matm) : undefined,
    });
    sendSuccess(res, data, "Lấy danh sách tài liệu thành công");
  },

  async listFolders(req: AuthenticatedRequest, res: Response) {
    sendSuccess(res, await documentService.listFolders(req.user!), "Lấy danh sách thư mục thành công");
  },

  async createFolder(req: AuthenticatedRequest, res: Response) {
    sendSuccess(res, await documentService.createFolder(req.user!, req.body?.ten), "Đã tạo thư mục", 201);
  },

  async renameFolder(req: AuthenticatedRequest, res: Response) {
    const data = await documentService.renameFolder(req.user!, Number(req.params.matm), req.body?.ten);
    sendSuccess(res, data, "Đã đổi tên thư mục");
  },

  async removeFolder(req: AuthenticatedRequest, res: Response) {
    const matm = Number(req.params.matm);
    await documentService.removeFolder(req.user!, matm);
    sendSuccess(res, { matm }, "Đã xóa thư mục");
  },

  async get(req: AuthenticatedRequest, res: Response) {
    sendSuccess(res, await documentService.get(req.user!, Number(req.params.matl)), "Lấy tài liệu thành công");
  },

  async create(req: AuthenticatedRequest, res: Response) {
    const data = await documentService.create(req.user!, req.query, req.query.filename, req.body);
    sendSuccess(res, data, "Tải tài liệu lên thành công", 201);
  },

  async createLink(req: AuthenticatedRequest, res: Response) {
    sendSuccess(res, await documentService.createLink(req.user!, req.body ?? {}), "Đã lưu liên kết", 201);
  },

  async addVersion(req: AuthenticatedRequest, res: Response) {
    const data = await documentService.addVersion(req.user!, Number(req.params.matl), req.query.filename, req.body);
    sendSuccess(res, data, "Đã thêm phiên bản mới", 201);
  },

  async update(req: AuthenticatedRequest, res: Response) {
    const data = await documentService.update(req.user!, Number(req.params.matl), req.body ?? {});
    sendSuccess(res, data, "Cập nhật tài liệu thành công");
  },

  async remove(req: AuthenticatedRequest, res: Response) {
    const matl = Number(req.params.matl);
    await documentService.remove(req.user!, matl);
    sendSuccess(res, { matl }, "Xóa tài liệu thành công");
  },

  async download(req: AuthenticatedRequest, res: Response) {
    const { version, data } = await documentService.download(
      req.user!,
      Number(req.params.matl),
      req.query.version ? Number(req.query.version) : undefined
    );
    res.attachment(version.tenFile);
    res.set({ "Content-Type": version.mime, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" });
    res.send(data);
  },
};
