import { apiClient } from './client'
import type { ChatRequest, ChatResponse } from '@/types/ai'

function requireBackendMode(): void {
  if (apiClient.getMode() !== 'backend') {
    throw new Error('Trợ lý AI chỉ hoạt động khi kết nối máy chủ, không dùng được ở chế độ Mock.')
  }
}

export async function sendChatMessage(payload: ChatRequest): Promise<ChatResponse> {
  requireBackendMode()
  return apiClient.request<ChatResponse>('/ai/chat', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function streamChatMessage(
  payload: ChatRequest,
  onChunk: (content: string) => void,
  signal?: AbortSignal
): Promise<void> {
  requireBackendMode()
  const response = await apiClient.requestStream('/ai/chat/stream', {
    method: 'POST',
    body: JSON.stringify(payload),
    signal,
  })

  if (!response.body) {
    throw new Error('Không thể kết nối AI Streaming')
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
