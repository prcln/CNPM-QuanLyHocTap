import { Router } from "express";
import { activityController } from "../controllers/activity.controller.js";
import { authenticateToken, requireRole } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/", authenticateToken, (req, res) => activityController.getActivities(req, res));
router.get("/drl-summary", authenticateToken, requireRole("SV"), (req, res) => activityController.getDrlSummary(req, res));

// CRUD Hoạt động ngoại khóa (GV, AD)
router.post("/", authenticateToken, requireRole("GV", "AD"), (req, res) => activityController.createActivity(req, res));
router.put("/:id", authenticateToken, requireRole("GV", "AD"), (req, res) => activityController.updateActivity(req, res));
router.delete("/:id", authenticateToken, requireRole("GV", "AD"), (req, res) => activityController.deleteActivity(req, res));

// Đăng ký / Hủy đăng ký hoạt động
router.post("/:id/toggle", authenticateToken, requireRole("SV"), (req, res) => activityController.toggleRegister(req, res));
router.post("/:id/register", authenticateToken, requireRole("SV"), (req, res) => activityController.toggleRegister(req, res));

// Sinh viên tự ghi nhận đã tham gia (chỉ khi đó mới được tính điểm), sau ngày hoạt động diễn ra
router.post("/:id/attend", authenticateToken, requireRole("SV"), (req, res) => activityController.attend(req, res));

export default router;
