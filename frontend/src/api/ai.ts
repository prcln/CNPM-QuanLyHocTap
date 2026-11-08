
import type { ChatRequest, ChatResponse } from '@/types/ai'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000'

export async function sendChatMessage(
  payload: ChatRequest
): Promise<ChatResponse> {
  const response = await fetch(`${API_BASE_URL}/api/v1/ai/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new Error(`Không thể gửi câu hỏi (${response.status})`)
  }

  return (await response.json()) as ChatResponse
}

export async function streamChatMessage(
  payload: ChatRequest,
  onChunk: (content: string) => void,
  signal?: AbortSignal
): Promise<void> {
  const baseUrl =
    import.meta.env.VITE_API_BASE_URL ??
    "http://localhost:3000";

  const response = await fetch(
  `${baseUrl}/api/v1/ai/chat/stream`,
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    signal,
  }
);

  if (!response.ok || !response.body) {
    throw new Error(
      `Không thể kết nối AI Streaming (${response.status})`
    );
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let buffer = "";
  let completed = false;

  const processEvent = (event: string) => {
    const data = event
      .split("\n")
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trimStart())
      .join("\n");

    if (!data) return;

    const parsed = JSON.parse(data) as {
      content?: string;
      done?: boolean;
      error?: string;
    };

    if (parsed.error) {
      throw new Error(parsed.error);
    }

    if (parsed.content) {
      onChunk(parsed.content);
    }

    if (parsed.done) {
      completed = true;
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      buffer += decoder.decode(value, {
        stream: true,
      });

      const events = buffer.split(/\r?\n\r?\n/);
      buffer = events.pop() ?? "";

      for (const event of events) {
        processEvent(event);
      }
    }

    buffer += decoder.decode();

    if (buffer.trim()) {
      processEvent(buffer);
    }

    if (!completed) {
      throw new Error(
        "Kết nối AI bị ngắt trước khi hoàn thành"
      );
    }
  } finally {
    reader.releaseLock();
  }
}
