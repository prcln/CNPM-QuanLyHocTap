import type { DocumentWithModelContext, ModelContext, WebMcpTool } from './types'

/**
 * Bản giả lập tối giản cho trình duyệt chưa hỗ trợ WebMCP, chỉ dùng khi phát triển.
 * Không kiểm tra inputSchema như trình duyệt thật.
 */
export function createDevModelContext(): ModelContext {
  const tools = new Map<string, WebMcpTool>()

  return {
    async registerTool(tool, options) {
      options?.signal?.throwIfAborted()
      if (tools.has(tool.name)) throw new Error(`Tool đã tồn tại: ${tool.name}`)
      tools.set(tool.name, tool)
      options?.signal?.addEventListener('abort', () => tools.delete(tool.name), { once: true })
    },
    async getTools() {
      return [...tools.values()]
        .map(({ name, description, inputSchema, annotations }) => ({ name, description, inputSchema, annotations }))
        .sort((a, b) => a.name.localeCompare(b.name))
    },
    async executeTool({ name }, input = {}) {
      const tool = tools.get(name)
      if (!tool) throw new Error(`Không tìm thấy tool: ${name}`)
      return JSON.stringify(await tool.execute(input))
    },
  }
}

export function installDevModelContext(): void {
  const doc = document as DocumentWithModelContext
  doc.modelContext ??= createDevModelContext()
}
