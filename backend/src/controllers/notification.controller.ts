import { Response } from "express";
import { notificationService } from "../services/notification.service.js";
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

export class NotificationController {
  list = handle(async (req, res) => {
    const unreadOnly = req.query.unreadOnly === "true";
    const limit = req.query.limit ? Number(req.query.limit) : undefined;
    const data = await notificationService.listMyNotifications(req.user!.matk, { unreadOnly, limit });
    sendSuccess(res, data, "Lấy danh sách thông báo thành công");
  });

  markRead = handle(async (req, res) => {
    const data = await notificationService.markRead(req.user!.matk, req.params.matb);
    sendSuccess(res, data, "Đã đánh dấu thông báo là đã đọc");
  });

  markAllRead = handle(async (req, res) => {
    const data = await notificationService.markAllRead(req.user!.matk);
    sendSuccess(res, data, "Đã đánh dấu tất cả thông báo là đã đọc");
  });

  getSettings = handle(async (req, res) => {
    const data = await notificationService.getSettings(req.user!.matk);
    sendSuccess(res, data, "Lấy cấu hình nhắc việc thành công");
  });

  updateSettings = handle(async (req, res) => {
    const data = await notificationService.updateSettings(req.user!.matk, req.body || {});
    sendSuccess(res, data, "Cập nhật cấu hình nhắc việc thành công");
  });
}

export const notificationController = new NotificationController();
