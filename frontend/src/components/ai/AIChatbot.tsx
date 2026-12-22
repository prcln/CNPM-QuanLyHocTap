import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Bot, Send, UserRound, LoaderCircle, Square, Trash2 } from 'lucide-react'
import { streamChatMessage } from '../../api/ai'
import { useAuth } from '@/context/AuthContext'
import type { ChatMessage } from '@/types/ai'

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Xin chào! Tôi là trợ lý học tập AI. Tôi có thể tra cứu lịch học, bài tập, điểm số của bạn và hướng dẫn dùng website. Bạn muốn hỏi điều gì?',
}

const MAX_SAVED_MESSAGES = 100

const SUGGESTIONS: Record<string, string[]> = {
  SV: [
    'Hôm nay mình có lịch học gì?',
    'Bài tập nào sắp đến hạn?',
    'Tóm tắt điểm số của mình',
    'Lập kế hoạch học tập tuần này',
  ],
  GV: ['Tuần này tôi có lịch dạy nào?', 'Hướng dẫn tôi sử dụng website'],
  AD: ['Hướng dẫn tôi sử dụng website'],
}

function loadMessages(storageKey: string): ChatMessage[] {
  const welcome = [WELCOME_MESSAGE]

  try {
    const saved = localStorage.getItem(storageKey)
    if (!saved) return welcome

    const parsed: unknown = JSON.parse(saved)

    if (
      !Array.isArray(parsed) ||
      parsed.length > MAX_SAVED_MESSAGES ||
      !parsed.every(
        (item) =>
          item !== null &&
          typeof item === 'object' &&
          typeof item.id === 'string' &&
          (item.role === 'user' || item.role === 'assistant') &&
          typeof item.content === 'string' &&
          item.content.length <= 20000
      )
    ) {
      return welcome
    }

    return parsed as ChatMessage[]
  } catch {
    return welcome
  }
}

export function AIChatbot() {
  const { user } = useAuth()
  // Mỗi tài khoản một lịch sử riêng: hội thoại có thể chứa điểm số
  const storageKey = `ai_chat_history_${user?.username ?? 'guest'}`
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadMessages(storageKey))

  const abortControllerRef = useRef<AbortController | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Bản cũ lưu chung một lịch sử cho mọi tài khoản trên trình duyệt
  useEffect(() => {
    localStorage.removeItem('ai_chat_history')
  }, [])

  useEffect(() => {
    const box = scrollRef.current
    if (box) box.scrollTop = box.scrollHeight
  }, [messages])

  // Lưu lịch sử chat vào localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify(messages.slice(-MAX_SAVED_MESSAGES))
      )
    } catch (error) {
      console.warn('Không thể lưu lịch sử chat:', error)
    }
  }, [messages, storageKey])

  // Hủy request khi component bị unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort()
    }
  }, [])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void sendMessage(input)
  }

  async function sendMessage(text: string) {
    const message = text.trim()

    if (!message || isStreaming || abortControllerRef.current) return

    const history = messages
      .filter(
        (item) =>
          item.id !== 'welcome' &&
          !item.isError &&
          item.content.trim() !== ''
      )
      .slice(-10)
      .map(({ role, content }) => ({ role, content }))

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: message,
    }

    const assistantId = crypto.randomUUID()

    const assistantMessage: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
    }

    const controller = new AbortController()
    abortControllerRef.current = controller

    setMessages((previous) => [
      ...previous,
      userMessage,
      assistantMessage,
    ])

    setInput('')
    setIsStreaming(true)

    try {
      await streamChatMessage(
        { message, history },
        (chunk) => {
          if (controller.signal.aborted) return

          setMessages((previous) =>
            previous.map((item) =>
              item.id === assistantId
                ? { ...item, content: item.content + chunk }
                : item
            )
          )
        },
        controller.signal
      )
    } catch (error) {
      if (controller.signal.aborted) {
        // Giữ lại phần nội dung đã nhận; bỏ bong bóng rỗng nếu chưa nhận gì
        setMessages((previous) =>
          previous.filter((item) => item.id !== assistantId || item.content)
        )
        return
      }

      console.error('AI streaming error:', error)

      // TypeError: fetch không tới được máy chủ; các lỗi khác đã có thông điệp tiếng Việt
      const reason =
        error instanceof Error && !(error instanceof TypeError)
          ? error.message
          : 'Không thể kết nối đến máy chủ. Vui lòng thử lại.'

      setMessages((previous) => [
        ...previous.filter((item) => item.id !== assistantId || item.content),
        { id: crypto.randomUUID(), role: 'assistant', content: reason, isError: true },
      ])
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null
      }
      setIsStreaming(false)
    }
  }

  function handleStop() {
    abortControllerRef.current?.abort()
  }

  const suggestions = messages.length === 1 ? SUGGESTIONS[user?.role ?? 'SV'] : []

  return (
    <section className="flex h-[650px] max-h-[75vh] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <header className="flex items-center gap-3 border-b border-border p-4">
        <div className="rounded-xl bg-primary/10 p-2 text-primary">
          <Bot className="h-6 w-6" />
        </div>

        <div>
          <h2 className="font-semibold">AI Student Assistant</h2>
          <p className="text-xs text-muted-foreground">
            Câu trả lời do AI tạo, hãy kiểm tra lại thông tin quan trọng
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMessages([WELCOME_MESSAGE])}
          disabled={isStreaming || messages.length <= 1}
          className="ml-auto flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
        >
          <Trash2 className="h-4 w-4" />
          Xóa hội thoại
        </button>
      </header>

      <div
        ref={scrollRef}
        className="flex-1 space-y-4 overflow-y-auto p-4"
        aria-live="polite"
      >
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex gap-3 ${
              message.role === 'user'
                ? 'flex-row-reverse'
                : 'flex-row'
            }`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted">
              {message.role === 'user' ? (
                <UserRound className="h-5 w-5" />
              ) : (
                <Bot className="h-5 w-5" />
              )}
            </div>

            <div
              className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm ${
                message.role === 'user'
                  ? 'bg-primary text-primary-foreground'
                  : message.isError
                    ? 'bg-destructive/10 text-destructive'
                    : 'bg-muted text-foreground'
              }`}
            >
              {message.content ||
                (isStreaming ? 'Đang tạo câu trả lời...' : '')}
            </div>
          </div>
        ))}

        {suggestions.length > 0 && (
          <div className="flex flex-wrap gap-2 pl-12">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => void sendMessage(suggestion)}
                className="cursor-pointer rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}

        {isStreaming && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle className="h-4 w-4 animate-spin" />
            AI đang trả lời...
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-3 border-t border-border p-4"
      >
        <input
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Nhập câu hỏi của bạn..."
          maxLength={2000}
          disabled={isStreaming}
          aria-label="Nhập câu hỏi"
          className="min-w-0 flex-1 rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring"
        />

        {isStreaming ? (
          <button
            type="button"
            onClick={handleStop}
            className="flex items-center justify-center gap-2 rounded-xl bg-destructive px-4 py-3 text-destructive-foreground transition-opacity hover:opacity-90"
            aria-label="Dừng trả lời"
          >
            <Square className="h-4 w-4" />
            <span>Dừng</span>
          </button>
        ) : (
          <button
            type="submit"
            disabled={!input.trim()}
            className="flex items-center justify-center rounded-xl bg-primary p-3 text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Gửi câu hỏi"
          >
            <Send className="h-5 w-5" />
          </button>
        )}
      </form>
    </section>
  )
}
