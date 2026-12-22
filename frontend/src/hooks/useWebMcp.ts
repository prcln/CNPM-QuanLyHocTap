import { useEffect } from 'react'
import { createWebMcpTools } from '@/lib/webmcp/tools'
import { installDevModelContext } from '@/lib/webmcp/devModelContext'
import type { DocumentWithModelContext } from '@/lib/webmcp/types'
import type { AuthUser } from '@/types/auth'

/** Đăng ký tool WebMCP theo phiên đăng nhập; đăng xuất thì tool dữ liệu bị gỡ. */
export function useWebMcp(user: AuthUser | null): void {
  useEffect(() => {
    if (import.meta.env.DEV) installDevModelContext()

    const { modelContext } = document as DocumentWithModelContext
    if (!modelContext) return

    const controller = new AbortController()
    for (const tool of createWebMcpTools(user)) {
      Promise.resolve(modelContext.registerTool(tool, { signal: controller.signal })).catch((error) => {
        if (!controller.signal.aborted) console.warn(`WebMCP: không đăng ký được ${tool.name}`, error)
      })
    }
    return () => controller.abort()
  }, [user])
}
