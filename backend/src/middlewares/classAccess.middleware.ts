import { Response, NextFunction } from "express";
import { classRepository } from "../repositories/class.repository.js";
import { classAccessService, canViewRoster, ClassRelation } from "../services/classAccess.service.js";
import { AuthenticatedRequest } from "../types/auth.types.js";
import { sendError } from "../utils/response.utils.js";

const rules = {
  view: () => true,
  roster: canViewRoster,
  manage: (relation: ClassRelation) => relation === "ADMIN" || relation === "LECTURER",
};

/**
 * Kiểm tra quyền trên lớp `:malh`. Đặt sau `authenticateToken`.
 */
export function requireClassAccess(action: keyof typeof rules) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    const malh = Number(req.params.malh);
    if (!Number.isInteger(malh) || malh <= 0) {
      sendError(res, 400, "Mã lớp (malh) không hợp lệ");
      return;
    }
    if (!(await classRepository.findByMalh(malh))) {
      sendError(res, 404, "Không tìm thấy lớp học");
      return;
    }
    const relation = await classAccessService.relationTo(req.user!, malh);
    if (!relation || !rules[action](relation)) {
      sendError(res, 403, "Bạn không có quyền truy cập lớp học này");
      return;
    }
    next();
  };
}
