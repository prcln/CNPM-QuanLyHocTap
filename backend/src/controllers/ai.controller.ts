import type { Response } from "express";
import { generateChatReply, streamChatReply, type ChatHistoryMessage } from "../services/ai.service.js";
import { AiServiceError, isAiConfigured } from "../services/deepseek.client.js";
import type { AuthenticatedRequest } from "../types/auth.types.js";
import { sendError } from "../utils/response.utils.js";

const MAX_MESSAGE_CHARS = 2000;
const MAX_HISTORY_ITEMS = 10;
const MAX_HISTORY_ITEM_CHARS = 20_000;
const GENERIC_ERROR = "Không thể hoàn thành câu trả lời AI. Vui lòng thử lại.";

function isHistoryItem(item: unknown): item is ChatHistoryMessage {
  if (item === null || typeof item !== "object") return false;
  const { role, content } = item as Record<string, unknown>;
  return (
    (role === "user" || role === "assistant") &&
    typeof content === "string" &&
    content.length <= MAX_HISTORY_ITEM_CHARS
  );
}

/** Trả về null và tự gửi lỗi nếu request không hợp lệ. */
function parseChatRequest(
  req: AuthenticatedRequest,
  res: Response
): { message: string; history: ChatHistoryMessage[] } | null {
  const { message, history = [] } = req.body ?? {};

  if (typeof message !== "string" || !message.trim()) {
    sendError(res, 400, "Nội dung câu hỏi không hợp lệ");
    return null;
  }
  if (message.length > MAX_MESSAGE_CHARS) {
    sendError(res, 400, `Câu hỏi không được vượt quá ${MAX_MESSAGE_CHARS} ký tự`);
    return null;
  }
  if (!Array.isArray(history) || history.length > MAX_HISTORY_ITEMS || !history.every(isHistoryItem)) {
    sendError(res, 400, "Lịch sử hội thoại không hợp lệ");
    return null;
  }
  if (!isAiConfigured()) {
    console.error("Thiếu DEEPSEEK_API_KEY trong backend/.env");
    sendError(res, 503, "Trợ lý AI chưa được cấu hình. Vui lòng báo quản trị viên.");
    return null;
  }

  return {
    message: message.trim(),
    history: history.map(({ role, content }: ChatHistoryMessage) => ({ role, content })),
  };
}

/** Hủy request tới DeepSeek khi trình duyệt đóng kết nối. */
function abortOnDisconnect(res: Response): AbortController {
  const controller = new AbortController();
  res.on("close", () => {
    if (!res.writableEnded) controller.abort();
  });
  return controller;
}

export async function chatController(req: AuthenticatedRequest, res: Response): Promise<void> {
  const input = parseChatRequest(req, res);
  if (!input) return;

  const controller = abortOnDisconnect(res);
  try {
    res.json(await generateChatReply(input.message, input.history, req.user!, controller.signal));
  } catch (error) {
    if (controller.signal.aborted) return;
    if (error instanceof AiServiceError) {
      sendError(res, error.statusCode, error.message);
      return;
    }
    console.error("AI chat error:", error);
    sendError(res, 500, GENERIC_ERROR);
  }
}

export async function streamChatController(req: AuthenticatedRequest, res: Response): Promise<void> {
  const input = parseChatRequest(req, res);
  if (!input) return;

  const controller = abortOnDisconnect(res);
  const send = (payload: object) => res.write(`data: ${JSON.stringify(payload)}\n\n`);

  res.status(200);
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  try {
    for await (const content of streamChatReply(input.message, input.history, req.user!, controller.signal)) {
      send({ content });
    }
    send({ done: true });
  } catch (error) {
    if (controller.signal.aborted) {
      console.log("Client disconnected. DeepSeek streaming cancelled");
      return;
    }
    if (!(error instanceof AiServiceError)) console.error("AI streaming error:", error);
    send({ error: error instanceof AiServiceError ? error.message : GENERIC_ERROR });
  }
  res.end();
}
