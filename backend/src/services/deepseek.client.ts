/** Client tối giản cho DeepSeek Chat Completions (định dạng tương thích OpenAI). */

export interface ToolCall {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
}

export type DeepSeekMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: ToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };

export interface ToolDefinition {
  type: "function";
  function: { name: string; description: string; parameters: Record<string, unknown> };
}

export type StreamEvent =
  | { type: "content"; text: string }
  | { type: "tool_calls"; calls: ToolCall[] };

/** Lỗi có thông điệp an toàn để hiển thị cho người dùng. */
export class AiServiceError extends Error {
  constructor(message: string, readonly statusCode: number) {
    super(message);
    this.name = "AiServiceError";
  }
}

const REQUEST_TIMEOUT_MS = 120_000;
const MAX_OUTPUT_TOKENS = 1500;

export function isAiConfigured(): boolean {
  return Boolean(process.env.DEEPSEEK_API_KEY?.trim());
}

function toServiceError(status: number): AiServiceError {
  switch (status) {
    case 401:
      return new AiServiceError("Trợ lý AI chưa được cấu hình đúng. Vui lòng báo quản trị viên.", 503);
    case 402:
      return new AiServiceError("Tài khoản DeepSeek của hệ thống đã hết số dư. Vui lòng báo quản trị viên.", 503);
    case 429:
    case 503:
      return new AiServiceError("Trợ lý AI đang quá tải. Vui lòng thử lại sau ít phút.", 503);
    default:
      return new AiServiceError("Không thể hoàn thành câu trả lời AI. Vui lòng thử lại.", 502);
  }
}

interface StreamChunk {
  error?: { message?: string };
  choices?: Array<{
    delta?: {
      content?: string | null;
      tool_calls?: Array<{ index: number; id?: string; function?: { name?: string; arguments?: string } }>;
    };
  }>;
}

export async function* streamCompletion(
  messages: DeepSeekMessage[],
  options: { tools?: ToolDefinition[]; allowTools?: boolean; signal?: AbortSignal } = {}
): AsyncGenerator<StreamEvent> {
  const { tools, allowTools = true, signal } = options;
  const baseUrl = (process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com").replace(/\/+$/, "");
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY?.trim()}`,
    },
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    body: JSON.stringify({
      model: process.env.DEEPSEEK_MODEL || "deepseek-flash",
      messages,
      stream: true,
      max_tokens: MAX_OUTPUT_TOKENS,
      temperature: 0.3,
      // DeepSeek bật thinking mặc định; tắt để trả lời nhanh và rẻ hơn
      thinking: { type: "disabled" },
      ...(tools?.length ? { tools, tool_choice: allowTools ? "auto" : "none" } : {}),
    }),
  });

  if (!response.ok || !response.body) {
    const detail = await response.text().catch(() => "");
    console.error(`DeepSeek API error ${response.status}: ${detail.slice(0, 500)}`);
    throw toServiceError(response.status);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const calls: ToolCall[] = [];
  let buffer = "";
  let finished = false;

  try {
    while (!finished) {
      const { done, value } = await reader.read();
      buffer += done ? decoder.decode() + "\n" : decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        if (!line.startsWith("data:")) continue; // bỏ qua dòng trống và ": keep-alive"
        const data = line.slice(5).trim();
        if (data === "[DONE]") {
          finished = true;
          break;
        }

        const chunk = JSON.parse(data) as StreamChunk;
        if (chunk.error) {
          console.error("DeepSeek stream error:", chunk.error.message);
          throw toServiceError(500);
        }

        const delta = chunk.choices?.[0]?.delta;
        if (delta?.content) yield { type: "content", text: delta.content };

        for (const part of delta?.tool_calls ?? []) {
          const call = (calls[part.index] ??= { id: "", type: "function", function: { name: "", arguments: "" } });
          if (part.id) call.id = part.id;
          if (part.function?.name) call.function.name += part.function.name;
          if (part.function?.arguments) call.function.arguments += part.function.arguments;
        }
      }
      if (done) break;
    }
    // Đứt kết nối giữa chừng: không coi câu trả lời cụt là hoàn chỉnh
    if (!finished) throw toServiceError(500);
  } finally {
    await reader.cancel().catch(() => undefined);
  }

  const completeCalls = calls.filter(Boolean);
  if (completeCalls.length > 0) yield { type: "tool_calls", calls: completeCalls };
}
