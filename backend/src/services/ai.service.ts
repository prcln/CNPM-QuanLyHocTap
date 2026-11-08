
export interface ChatResponse {
  reply: string;
}

export interface ChatHistoryMessage {
  role: "user" | "assistant";
  content: string;
}

interface OllamaChatResponse {
  message?: {
    role: string;
    content: string;
  };
}

export async function generateChatReply(
  message: string,
  history: ChatHistoryMessage[] = []
): Promise<ChatResponse> {
  const response = await fetch(
    "http://127.0.0.1:11434/api/chat",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(120000),
      body: JSON.stringify({
        model: "qwen3:1.7b",
        stream: false,
        think: false,
        messages: [
          {
            role: "system",
            content:
              "Bạn là trợ lý học tập AI dành cho sinh viên. " +
              "Trả lời bằng tiếng Việt, chính xác, dễ hiểu. " +
              "Giải thích ngắn gọn, có ví dụ khi cần. " +
              "Nếu không chắc chắn, hãy nói rõ giới hạn. " +
              "Không bịa lịch học, điểm số hoặc deadline.",
          },
          ...history,
          {
            role: "user",
            content: message,
          },
        ],
      }),
    }
  );

  if (!response.ok) {
    throw new Error(
      `Ollama API error: ${response.status}`
    );
  }

  const data =
    (await response.json()) as OllamaChatResponse;

  const reply = data.message?.content?.trim();

  if (!reply) {
    throw new Error("Ollama không trả về nội dung");
  }

  return { reply };
}

export async function* streamChatReply(
  message: string,
  history: ChatHistoryMessage[] = [],
  signal?: AbortSignal
): AsyncGenerator<string> {
  const response = await fetch(
    "http://127.0.0.1:11434/api/chat",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(120000)])
        : AbortSignal.timeout(120000),
      body: JSON.stringify({
        model: "qwen3:1.7b",
        stream: true,
        think: false,
        messages: [
          {
            role: "system",
            content:
              "Bạn là trợ lý học tập AI dành cho sinh viên. " +
              "Trả lời bằng tiếng Việt rõ ràng, chính xác. " +
              "Nếu không chắc chắn, hãy nói rõ giới hạn. " +
              "Không bịa lịch học, điểm số hoặc deadline.",
          },
          ...history,
          {
            role: "user",
            content: message,
          },
        ],
      }),
    }
  );

  if (!response.ok || !response.body) {
    throw new Error(
      `Ollama streaming error: ${response.status}`
    );
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        if (!line.trim()) continue;

        const chunk = JSON.parse(line) as {
          message?: { content?: string };
          error?: string;
        };

        if (chunk.error) {
          throw new Error(chunk.error);
        }

        if (chunk.message?.content) {
          yield chunk.message.content;
        }
      }
    }
  } finally {
  try {
    await reader.cancel()
  } catch {
    // Luồng có thể đã đóng hoặc bị hủy trước đó.
  }
  reader.releaseLock()
}
}
