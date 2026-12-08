/** Phần API WebMCP mà ứng dụng dùng: https://webmachinelearning.github.io/webmcp/ */
export interface WebMcpTool {
  name: string
  description: string
  inputSchema: Record<string, unknown>
  annotations?: { readOnlyHint?: boolean; untrustedContentHint?: boolean }
  execute: (input: Record<string, unknown>) => unknown | Promise<unknown>
}

export interface ModelContext {
  registerTool: (tool: WebMcpTool, options?: { signal?: AbortSignal }) => Promise<void> | void
  getTools?: () => Promise<Array<Pick<WebMcpTool, 'name' | 'description' | 'inputSchema' | 'annotations'>>>
  executeTool?: (tool: { name: string }, input?: Record<string, unknown>) => Promise<string | null>
}

export type DocumentWithModelContext = Document & { modelContext?: ModelContext }
