import { Router } from "express";
import { chatController, streamChatController } from "../controllers/ai.controller.js";
import { authenticateToken } from "../middlewares/auth.middleware.js";
import { createRateLimiter } from "../middlewares/rateLimit.middleware.js";

const router = Router();

// Bắt buộc đăng nhập: AI đọc dữ liệu cá nhân và mỗi câu hỏi đều tốn phí DeepSeek
router.use(authenticateToken);
router.use(
  createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: Number(process.env.AI_RATE_LIMIT_MAX) || 40,
    message: "Bạn đã hỏi AI quá nhiều trong thời gian ngắn. Vui lòng thử lại sau.",
  })
);

router.post("/chat", chatController);
router.post("/chat/stream", streamChatController);

export default router;
