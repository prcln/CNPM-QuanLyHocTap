
import type { Request, Response } from "express";
import { generateChatReply } from "../services/ai.service.js";
import type { ChatHistoryMessage } from "../services/ai.service.js";

export async function chatController(
  req: Request,
  res: Response
): Promise<void> {
  const message = req.body?.message;

  if (typeof message !== "string" || !message.trim()) {
    res.status(400).json({
      code: "INVALID_MESSAGE",
      message: "Nội dung câu hỏi không hợp lệ",
    });
    return;
  }

  if (message.length > 2000) {
    res.status(400).json({
      code: "MESSAGE_TOO_LONG",
      message: "Câu hỏi không được vượt quá 2000 ký tự",
    });
    return;
  }

  // Kiểm tra lịch sử hội thoại từ frontend
  const rawHistory = req.body?.history;

  let history: ChatHistoryMessage[] = [];

  if (
    Array.isArray(rawHistory) &&
    rawHistory.length <= 10 &&
    rawHistory.every(
      (item) =>
        item !== null &&
        typeof item === "object" &&
        (item.role === "user" || item.role === "assistant") &&
        typeof item.content === "string" &&
        item.content.length <= 2000
    )
  ) {
    history = rawHistory;
  }

  try {
    const result = await generateChatReply(
      message.trim(),
      history
    );

    res.status(200).json(result);
  } catch (error) {
    console.error("AI Chatbot error:", error);

    res.status(500).json({
      code: "AI_SERVICE_ERROR",
      message: "Không thể xử lý câu hỏi lúc này",
    });
  }
}
