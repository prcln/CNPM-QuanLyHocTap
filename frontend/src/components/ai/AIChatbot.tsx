import { useEffect, useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Bot, Send, UserRound, LoaderCircle } from 'lucide-react'
import { sendChatMessage } from '@/api/ai'
import type { ChatMessage } from '@/types/ai'

export function AIChatbot() {
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
  const welcome: ChatMessage[] = [
    {
      id: 'welcome',
      role: 'assistant',
      content: 'Xin chào! Tôi là trợ lý học tập AI. Bạn muốn hỏi điều gì?',
    },
  ]

  try {
    const saved = localStorage.getItem('ai_chat_history')
    if (!saved) return welcome

    const parsed: unknown = JSON.parse(saved)

    if (
      !Array.isArray(parsed) ||
      parsed.length > 100 ||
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
})
useEffect(() => {
  try {
    localStorage.setItem(
      'ai_chat_history',
      JSON.stringify(messages)
    )
  } catch (error) {
    console.warn('Không thể lưu lịch sử chat:', error)
  }
}, [messages])


  const chatMutation = useMutation({
    mutationFn: sendChatMessage,
  })

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const message = input.trim()

    if (!message || chatMutation.isPending) return

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: message,
    }

    setMessages((previous) => [...previous, userMessage])
    setInput('')

    try {
      const history = messages
      .filter((item) => item.id !== 'welcome')
      .slice(-10)
      .map(({ role, content }) => ({ role, content }))

const result = await chatMutation.mutateAsync({
  message,
  history,
})
      setMessages((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: result.reply,
        },
      ])
    } catch {
      setMessages((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content:
            'Không thể kết nối đến máy chủ AI. Hãy kiểm tra backend.',
        },
      ])
    }
  }

  return (
    <section className="flex h-[650px] max-h-[75vh] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <header className="flex items-center gap-3 border-b border-border p-4">
        <div className="rounded-xl bg-primary/10 p-2 text-primary">
          <Bot className="h-6 w-6" />
        </div>

        <div>
          <h2 className="font-semibold">AI Student Assistant</h2>
          <p className="text-xs text-muted-foreground">
            Trợ lý học tập thông minh
          </p>
        </div>
      </header>

      <div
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
                  : 'bg-muted text-foreground'
              }`}
            >
              {message.content}
            </div>
          </div>
        ))}

        {chatMutation.isPending && (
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
          disabled={chatMutation.isPending}
          aria-label="Nhập câu hỏi"
          className="min-w-0 flex-1 rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        />

        <button
          type="submit"
          disabled={!input.trim() || chatMutation.isPending}
          className="flex items-center justify-center rounded-xl bg-primary p-3 text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Gửi câu hỏi"
        >
          <Send className="h-5 w-5" />
        </button>
      </form>
    </section>
  )
}