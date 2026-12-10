import { Router } from "express";
import { assignmentController } from "../controllers/assignment.controller.js";
import { authenticateToken, requireRole } from "../middlewares/auth.middleware.js";

const router = Router();

// Mọi endpoint nhóm bài tập yêu cầu đăng nhập role SV và thuộc lớp của bài tập đó
router.use(authenticateToken, requireRole("SV"));

router.get("/:manhom", (req, res) => assignmentController.getGroupById(req, res));
router.put("/:manhom", (req, res) => assignmentController.updateGroup(req, res));
router.delete("/:manhom", (req, res) => assignmentController.deleteGroup(req, res));

router.get("/:manhom/members", (req, res) => assignmentController.getGroupMembers(req, res));
router.post("/:manhom/members/:masv", (req, res) => assignmentController.addMember(req, res));
router.delete("/:manhom/members/:masv", (req, res) => assignmentController.removeMember(req, res));

export default router;
