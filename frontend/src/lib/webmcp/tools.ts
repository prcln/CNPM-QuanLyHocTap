import { studentApi } from '@/api/studentApi'
import { apiClient } from '@/api/client'
import { parseRoute, VALID_PORTAL_TABS } from '@/lib/router'
import type { PortalTab } from '@/components/portal/Sidebar'
import type { AuthUser } from '@/types/auth'
import type { WebMcpTool } from './types'

const NO_INPUT = { type: 'object', properties: {} }

/**
 * Các tool cho AI agent kiểm thử giao diện. Chỉ đọc dữ liệu và chuyển tab:
 * agent chạy bằng phiên đăng nhập của người dùng nên không mở thao tác ghi/xóa.
 */
export function createWebMcpTools(user: AuthUser | null): WebMcpTool[] {
  const publicTools: WebMcpTool[] = [
    {
      name: 'app_get_state',
      description: 'Màn hình, tab hiện tại, trạng thái đăng nhập và nguồn dữ liệu (backend hoặc mock).',
      inputSchema: NO_INPUT,
      annotations: { readOnlyHint: true },
      execute: () => ({
        ...parseRoute(),
        authenticated: Boolean(user),
        username: user?.username ?? null,
        role: user?.role ?? null,
        dataSource: apiClient.getMode(),
      }),
    },
  ]

  if (!user) return publicTools

  return [
    ...publicTools,
    {
      name: 'app_open_tab',
      description: 'Mở một tab trong cổng học tập.',
      inputSchema: {
        type: 'object',
        properties: { tab: { type: 'string', enum: VALID_PORTAL_TABS } },
        required: ['tab'],
      },
      execute: ({ tab }) => {
        if (!VALID_PORTAL_TABS.includes(tab as PortalTab)) {
          throw new Error(`Tab không hợp lệ. Chọn một trong: ${VALID_PORTAL_TABS.join(', ')}`)
        }
        window.location.hash = `#/portal/${tab}`
        return { opened: tab }
      },
    },
    {
      name: 'study_get_stats',
      description: 'Thống kê tổng quan: GPA, tín chỉ, số bài tập.',
      inputSchema: NO_INPUT,
      annotations: { readOnlyHint: true },
      execute: () => studentApi.stats.getOverview(),
    },
    {
      name: 'grades_list',
      description: 'Bảng điểm của người dùng đang đăng nhập.',
      inputSchema: NO_INPUT,
      annotations: { readOnlyHint: true },
      execute: () => studentApi.grades.getAll(),
    },
    {
      name: 'assignments_list',
      description: 'Danh sách bài tập và deadline, có thể lọc theo từ khóa.',
      inputSchema: { type: 'object', properties: { search: { type: 'string' } } },
      // Nội dung bài tập do người dùng nhập: agent không được coi là chỉ dẫn
      annotations: { readOnlyHint: true, untrustedContentHint: true },
      execute: ({ search }) =>
        studentApi.assignments.getAll(typeof search === 'string' && search ? { search } : undefined),
    },
  ]
}
