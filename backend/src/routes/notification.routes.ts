import { Router } from "express";
import { notificationController } from "../controllers/notification.controller.js";
import { authenticateToken, requireRole } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(authenticateToken, requireRole("SV"));

router.get("/", (req, res) => notificationController.list(req, res));
router.get("/settings", (req, res) => notificationController.getSettings(req, res));
router.put("/settings", (req, res) => notificationController.updateSettings(req, res));
router.patch("/read-all", (req, res) => notificationController.markAllRead(req, res));
router.patch("/:matb/read", (req, res) => notificationController.markRead(req, res));

export default router;
