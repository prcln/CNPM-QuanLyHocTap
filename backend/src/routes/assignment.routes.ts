import { Router } from "express";
import { assignmentController } from "../controllers/assignment.controller.js";
import { authenticateToken, requireRole } from "../middlewares/auth.middleware.js";

const router = Router();

// Mọi endpoint bài tập yêu cầu đăng nhập role SV và giới hạn trong các lớp sinh viên đang học
router.use(authenticateToken, requireRole("SV"));

router.get("/", (req, res) => assignmentController.getAllAssignments(req, res));
router.post("/", (req, res) => assignmentController.createAssignment(req, res));

router.get("/:mabt", (req, res) => assignmentController.getAssignmentById(req, res));
router.put("/:mabt", (req, res) => assignmentController.updateAssignment(req, res));
router.patch("/:mabt/status", (req, res) => assignmentController.updateStatus(req, res));
router.patch("/:mabt/toggle-status", (req, res) => assignmentController.toggleStatus(req, res));
router.post("/:mabt/toggle-status", (req, res) => assignmentController.toggleStatus(req, res));
router.delete("/:mabt", (req, res) => assignmentController.deleteAssignment(req, res));

router.get("/:mabt/groups", (req, res) => assignmentController.getGroups(req, res));
router.post("/:mabt/groups", (req, res) => assignmentController.createGroup(req, res));

export default router;
