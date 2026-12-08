import { describe, expect, it } from 'vitest'
import { checkFile, formatSize, MAX_FILE_BYTES, previewType } from '@/lib/documents'

describe('checkFile', () => {
  it('nhận file học tập, không phân biệt hoa thường', () => {
    expect(checkFile({ name: 'Slide.PDF', size: 100 })).toBeNull()
  })

  it('từ chối định dạng lạ, file rỗng và quá 10 MB', () => {
    expect(checkFile({ name: 'setup.exe', size: 100 })).toContain('Định dạng')
    expect(checkFile({ name: 'khong-duoi', size: 100 })).toContain('Định dạng')
    expect(checkFile({ name: 'a.txt', size: 0 })).toBe('File rỗng')
    expect(checkFile({ name: 'a.txt', size: MAX_FILE_BYTES + 1 })).toBe('File vượt quá 10 MB')
  })
})

describe('formatSize', () => {
  it('đổi đơn vị', () => {
    expect([formatSize(512), formatSize(2048), formatSize(3 * 1024 * 1024)]).toEqual(['512 B', '2 KB', '3.0 MB'])
  })
})

describe('previewType', () => {
  it('xem trước PDF, ảnh, văn bản; file Office chỉ tải xuống', () => {
    expect(previewType('a.PDF')?.kind).toBe('pdf')
    expect(previewType('a.jpeg')?.kind).toBe('image')
    expect(previewType('ghi-chu.md')).toEqual({ kind: 'text', mime: 'text/plain' })
    expect(previewType('bao-cao.docx')).toBeNull()
  })
})
