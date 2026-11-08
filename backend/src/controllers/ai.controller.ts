
import type { Request, Response } from "express";
import {
  generateChatReply,
  streamChatReply,
} from "../services/ai.service.js";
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

export async function streamChatController(
  req: Request,
  res: Response
): Promise<void> {
  const message = req.body?.message;
  const rawHistory = req.body?.history;

  if (
    typeof message !== "string" ||
    !message.trim() ||
    message.length > 2000
  ) {
    res.status(400).json({
      code: "INVALID_MESSAGE",
      message: "Nội dung câu hỏi không hợp lệ",
    });
    return;
  }

  if (
    rawHistory !== undefined &&
    (
      !Array.isArray(rawHistory) ||
      rawHistory.length > 10 ||
      !rawHistory.every(
        (item) =>
          item !== null &&
          typeof item === "object" &&
          (item.role === "user" || item.role === "assistant") &&
          typeof item.content === "string" &&
          item.content.length <= 2000
      )
    )
  ) {
    res.status(400).json({
      code: "INVALID_HISTORY",
      message: "Lịch sử hội thoại không hợp lệ",
    });
    return;
  }

  const history = rawHistory ?? [];

  const controller = new AbortController();

  // Khi kết nối từ trình duyệt đóng, hủy request tới Ollama.
  const handleClose = () => {
    if (!res.writableEnded) {
      console.log("Client disconnected. Aborting Ollama...");
      controller.abort();
    }
  };

  res.on("close", handleClose);

  res.status(200);
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  try {
    for await (const chunk of streamChatReply(
      message.trim(),
      history,
      controller.signal
    )) {
      if (controller.signal.aborted || res.destroyed) {
        break;
      }

      res.write(
        `data: ${JSON.stringify({ content: chunk })}\n\n`
      );
    }

    if (!controller.signal.aborted && !res.destroyed) {
      res.write(
        `data: ${JSON.stringify({ done: true })}\n\n`
      );
      res.end();
    }
  } catch (error) {
    if (controller.signal.aborted) {
      console.log("Ollama streaming cancelled");
      return;
    }

    console.error("AI streaming error:", error);

    if (!res.destroyed) {
      res.write(
        `data: ${JSON.stringify({
          error: "Không thể hoàn thành câu trả lời AI",
        })}\n\n`
      );
      res.end();
    }
  } finally {
    res.off("close", handleClose);
  }
}
