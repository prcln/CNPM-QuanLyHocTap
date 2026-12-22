import { Router } from "express";
import { scheduleController } from "../controllers/schedule.controller.js";
import { authenticateToken, requireRole } from "../middlewares/auth.middleware.js";

const router = Router();
router.use(authenticateToken);

router.get("/", (req, res) => scheduleController.getSemesters(req, res));
router.put("/:hocKy", requireRole("AD"), (req, res) => scheduleController.saveSemester(req, res));

export default router;
