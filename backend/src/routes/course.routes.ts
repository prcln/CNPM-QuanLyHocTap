import { Router } from "express";
import { courseController } from "../controllers/course.controller.js";
import { authenticateToken, requireRole } from "../middlewares/auth.middleware.js";
import { validateBody } from "../middlewares/validation.middleware.js";

const router = Router();

// Xem danh mục học phần: mọi tài khoản đã đăng nhập
router.get("/", authenticateToken, (req, res) => courseController.getCourses(req, res));
router.get("/:id", authenticateToken, (req, res) => courseController.getCourseById(req, res));

// Quản trị học phần: chỉ AD
router.post(
  "/",
  authenticateToken,
  requireRole("AD"),
  (req, res, next) => {
    if (!req.body.mahp && req.body.code) req.body.mahp = req.body.code;
    if (!req.body.ten && req.body.name) req.body.ten = req.body.name;
    next();
  },
  validateBody([
    { field: "mahp", required: true, type: "string" },
    { field: "ten", required: true, type: "string" },
  ]),
  (req, res) => courseController.createCourse(req, res)
);
router.put("/:id", authenticateToken, requireRole("AD"), (req, res) => courseController.updateCourse(req, res));
router.delete("/:id", authenticateToken, requireRole("AD"), (req, res) => courseController.deleteCourse(req, res));

export default router;
