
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
