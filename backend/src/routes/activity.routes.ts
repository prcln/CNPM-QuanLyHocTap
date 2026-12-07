import { Router } from "express";
import { activityController } from "../controllers/activity.controller.js";
import { authenticateToken, requireRole } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/", authenticateToken, (req, res) => activityController.getActivities(req, res));
router.get("/drl-summary", authenticateToken, requireRole("SV"), (req, res) => activityController.getDrlSummary(req, res));

// Đăng ký / Hủy đăng ký hoạt động
router.post("/:id/toggle", authenticateToken, requireRole("SV"), (req, res) => activityController.toggleRegister(req, res));
router.post("/:id/register", authenticateToken, requireRole("SV"), (req, res) => activityController.toggleRegister(req, res));

// Xác nhận sinh viên đã tham gia (chỉ khi đó mới được tính điểm)
router.post("/:id/attendance/:masv", authenticateToken, requireRole("GV", "AD"), (req, res) =>
  activityController.confirmAttendance(req, res)
);

export default router;
