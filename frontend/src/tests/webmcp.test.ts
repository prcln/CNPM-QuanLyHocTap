import { describe, it, expect, beforeEach } from 'vitest'
import { createWebMcpTools } from '@/lib/webmcp/tools'
import { createDevModelContext } from '@/lib/webmcp/devModelContext'
import type { AuthUser } from '@/types/auth'

const student: AuthUser = { username: 'sv_test', role: 'SV' }
const names = (user: AuthUser | null) => createWebMcpTools(user).map((t) => t.name)

describe('WebMCP tools', () => {
  beforeEach(() => {
    window.location.hash = ''
  })

  it('only exposes app state before login', () => {
    expect(names(null)).toEqual(['app_get_state'])
  })

  it('exposes read and navigation tools after login, with no write tools', () => {
    expect(names(student)).toEqual([
      'app_get_state',
      'app_open_tab',
      'study_get_stats',
      'grades_list',
      'assignments_list',
    ])
  })

  it('opens a valid tab and rejects an unknown one', async () => {
    const context = createDevModelContext()
    for (const tool of createWebMcpTools(student)) await context.registerTool(tool)

    await context.executeTool!({ name: 'app_open_tab' }, { tab: 'grades' })
    expect(window.location.hash).toBe('#/portal/grades')
    await expect(context.executeTool!({ name: 'app_open_tab' }, { tab: 'khong-ton-tai' })).rejects.toThrow('Tab không hợp lệ')
  })

  it('unregisters tools when the signal aborts', async () => {
    const context = createDevModelContext()
    const controller = new AbortController()
    for (const tool of createWebMcpTools(student)) {
      await context.registerTool(tool, { signal: controller.signal })
    }
    controller.abort()
    expect(await context.getTools!()).toEqual([])
  })
})
