
import { Router } from "express";
import {
  chatController,
  streamChatController,
} from "../controllers/ai.controller.js";

const router = Router();

router.post("/chat", chatController);
router.post("/chat/stream", streamChatController);

export default router;
