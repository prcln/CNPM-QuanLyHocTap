export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  /** Thông báo lỗi hiển thị trong khung chat, không gửi lại cho AI */
  isError?: boolean
}

export interface ChatRequest {
  message: string
  history?: Array<{
    role: 'user' | 'assistant'
    content: string
  }>
}

export interface ChatResponse {
  reply: string
}
