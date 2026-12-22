import { Router } from "express";
import { authController } from "../controllers/auth.controller.js";
import { authenticateToken } from "../middlewares/auth.middleware.js";
import { validateBody } from "../middlewares/validation.middleware.js";
import { createLoginThrottle, rateLimitConfig } from "../middlewares/rateLimit.middleware.js";

const router = Router();

const loginThrottle = createLoginThrottle({
  windowMs: rateLimitConfig.loginWindowMs,
  maxPerAccount: rateLimitConfig.loginMaxPerAccount,
  maxPerIp: rateLimitConfig.loginMaxPerIp,
});

// Public endpoints
router.post(
  "/register",
  validateBody([
    { field: "username", required: true, type: "string", min: 3 },
    { field: "password", required: true, type: "string", min: 6 },
  ]),
  (req, res) => authController.register(req, res)
);

router.post(
  "/login",
  loginThrottle,
  validateBody([
    { field: "username", required: true, type: "string" },
    { field: "password", required: true, type: "string" },
  ]),
  (req, res) => authController.login(req, res)
);

router.post("/refresh", (req, res) => authController.refresh(req, res));
router.post("/logout", (req, res) => authController.logout(req, res));

// Protected endpoints
router.post(
  "/change-password",
  authenticateToken,
  validateBody([
    { field: "currentPassword", required: true, type: "string" },
    { field: "newPassword", required: true, type: "string", min: 6 },
  ]),
  (req, res) => authController.changePassword(req, res)
);
router.get("/me", authenticateToken, (req, res) => authController.getMe(req, res));

export default router;
