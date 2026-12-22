// Cùng giới hạn với backend/src/utils/fileValidation.ts (máy chủ vẫn là nơi quyết định)
export const MAX_FILE_BYTES = 10 * 1024 * 1024
export const ALLOWED_EXTENSIONS = [
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.md', '.png', '.jpg', '.jpeg',
]

/** Trả về thông báo lỗi, hoặc null nếu file được phép tải lên. */
export function checkFile(file: { name: string; size: number }): string | null {
  const dot = file.name.lastIndexOf('.')
  const extension = dot >= 0 ? file.name.slice(dot).toLowerCase() : ''
  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    return `Định dạng không được hỗ trợ. Chỉ chấp nhận: ${ALLOWED_EXTENSIONS.join(', ')}`
  }
  if (file.size === 0) return 'File rỗng'
  if (file.size > MAX_FILE_BYTES) return 'File vượt quá 10 MB'
  return null
}

/** Cùng quy tắc với backend: chỉ http/https, không kèm tên đăng nhập, tối đa 2048 ký tự. Trả về lỗi hoặc null. */
export function checkLink(raw: string): string | null {
  const text = raw.trim()
  if (!text) return 'Hãy nhập liên kết'
  if (text.length > 2048) return 'Liên kết tối đa 2048 ký tự'
  let url: URL
  try {
    url = new URL(text)
  } catch {
    return 'Liên kết không hợp lệ'
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    return 'Chỉ chấp nhận liên kết http/https, không kèm tên đăng nhập'
  }
  return null
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export type PreviewKind = 'pdf' | 'image' | 'text'

const PREVIEW: Record<string, { kind: PreviewKind; mime: string }> = {
  pdf: { kind: 'pdf', mime: 'application/pdf' },
  png: { kind: 'image', mime: 'image/png' },
  jpg: { kind: 'image', mime: 'image/jpeg' },
  jpeg: { kind: 'image', mime: 'image/jpeg' },
  txt: { kind: 'text', mime: 'text/plain' },
  md: { kind: 'text', mime: 'text/plain' },
}

/**
 * Kiểu xem trước theo đuôi file; null = chỉ tải xuống (Word, Excel, PowerPoint).
 * MIME lấy từ bảng này để blob không bao giờ bị trình duyệt hiểu là HTML.
 */
export function previewType(fileName: string) {
  return PREVIEW[fileName.slice(fileName.lastIndexOf('.') + 1).toLowerCase()] ?? null
}
