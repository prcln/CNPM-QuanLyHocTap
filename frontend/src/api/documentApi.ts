import { apiClient } from './client'
import { sleep } from './mockProvider'

export interface DocumentVersion {
  soPhienBan: number
  tenFile: string
  kichThuoc: number
  createdAt: string
}

export interface StudyDocument {
  matl: number
  ten: string
  moTa: string
  malh: number | null
  matm: number | null
  updatedAt: string
  /** URL khi tài liệu là liên kết; null khi là tệp tải lên */
  lienKet: string | null
  /** Không có với tài liệu dạng liên kết */
  latest?: DocumentVersion
  /** Mới nhất đứng đầu */
  versions: DocumentVersion[]
}

export interface DocumentInput {
  ten: string
  moTa: string
  malh: number | null
  matm: number | null
}

export interface LinkInput extends DocumentInput {
  lienKet: string
}

export interface DocumentFolder {
  matm: number
  ten: string
  soTaiLieu: number
}

const isBackend = () => apiClient.getMode() === 'backend'

const upload = async (path: string, params: Record<string, string>, file: File) => {
  const { data } = await apiClient.request<{ data: StudyDocument }>(`${path}?${new URLSearchParams(params)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: file,
  })
  return data
}

// Chế độ mock: chỉ giữ trong bộ nhớ trình duyệt, tải lại trang sẽ mất
let mockDocs: StudyDocument[] = []
let mockId = 0
let mockFolders: { matm: number; ten: string }[] = []
let mockFolderId = 0
const mockFiles = new Map<string, Blob>()

const mockVersion = (matl: number, soPhienBan: number, file: File): DocumentVersion => {
  mockFiles.set(`${matl}/${soPhienBan}`, file)
  return { soPhienBan, tenFile: file.name, kichThuoc: file.size, createdAt: new Date().toISOString() }
}

const mockChange = (matl: number, change: (doc: StudyDocument) => Partial<StudyDocument>) => {
  mockDocs = mockDocs.map((d) =>
    d.matl === matl ? { ...d, ...change(d), updatedAt: new Date().toISOString() } : d
  )
}

const checkFolderName = (ten: string, ignore?: number) => {
  if (mockFolders.some((f) => f.matm !== ignore && f.ten.toLowerCase() === ten.toLowerCase())) {
    throw new Error('Bạn đã có thư mục trùng tên')
  }
}

export const documentApi = {
  listFolders: async (signal?: AbortSignal): Promise<DocumentFolder[]> => {
    if (isBackend()) {
      const { data } = await apiClient.request<{ data: DocumentFolder[] }>('/documents/folders', { signal })
      return data
    }
    return mockFolders.map((f) => ({ ...f, soTaiLieu: mockDocs.filter((d) => d.matm === f.matm).length }))
  },

  createFolder: async (ten: string) => {
    if (isBackend()) {
      await apiClient.request('/documents/folders', { method: 'POST', body: JSON.stringify({ ten }) })
      return
    }
    checkFolderName(ten)
    mockFolders = [...mockFolders, { matm: ++mockFolderId, ten }]
  },

  renameFolder: async (matm: number, ten: string) => {
    if (isBackend()) {
      await apiClient.request(`/documents/folders/${matm}`, { method: 'PATCH', body: JSON.stringify({ ten }) })
      return
    }
    checkFolderName(ten, matm)
    mockFolders = mockFolders.map((f) => (f.matm === matm ? { matm, ten } : f))
  },

  removeFolder: async (matm: number) => {
    if (isBackend()) {
      await apiClient.request(`/documents/folders/${matm}`, { method: 'DELETE' })
      return
    }
    mockFolders = mockFolders.filter((f) => f.matm !== matm)
    mockDocs = mockDocs.map((d) => (d.matm === matm ? { ...d, matm: null } : d))
  },

  /** folder: '' = tất cả, 'none' = chưa phân loại, còn lại là mã thư mục */
  list: async (search: string, classId: string, folder: string, signal?: AbortSignal): Promise<StudyDocument[]> => {
    if (isBackend()) {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (classId) params.set('malh', classId)
      if (folder) params.set('matm', folder)
      const { data } = await apiClient.request<{ data: StudyDocument[] }>(`/documents?${params}`, { signal })
      return data
    }
    await sleep()
    const keyword = search.toLowerCase()
    return mockDocs.filter(
      (d) =>
        (!classId || String(d.malh) === classId) &&
        (!folder || String(d.matm ?? 'none') === folder) &&
        [d.ten, d.moTa, d.latest?.tenFile ?? '', d.lienKet ?? ''].some((v) => v.toLowerCase().includes(keyword))
    )
  },

  create: async (file: File, input: DocumentInput) => {
    if (isBackend()) {
      const params: Record<string, string> = { filename: file.name, ten: input.ten, moTa: input.moTa }
      if (input.malh !== null) params.malh = String(input.malh)
      if (input.matm !== null) params.matm = String(input.matm)
      await upload('/documents', params, file)
      return
    }
    const matl = ++mockId
    const version = mockVersion(matl, 1, file)
    mockDocs = [
      {
        matl,
        ...input,
        ten: input.ten || file.name.replace(/\.[^.]+$/, ''),
        lienKet: null,
        updatedAt: version.createdAt,
        latest: version,
        versions: [version],
      },
      ...mockDocs,
    ]
  },

  createLink: async (input: LinkInput) => {
    if (isBackend()) {
      await apiClient.request('/documents/links', { method: 'POST', body: JSON.stringify(input) })
      return
    }
    mockDocs = [
      {
        ...input,
        matl: ++mockId,
        ten: input.ten || new URL(input.lienKet).hostname,
        updatedAt: new Date().toISOString(),
        versions: [],
      },
      ...mockDocs,
    ]
  },

  addVersion: async (matl: number, file: File) => {
    if (isBackend()) {
      await upload(`/documents/${matl}/versions`, { filename: file.name }, file)
      return
    }
    mockChange(matl, (d) => {
      const version = mockVersion(matl, (d.latest?.soPhienBan ?? 0) + 1, file)
      return { latest: version, versions: [version, ...d.versions] }
    })
  },

  update: async (matl: number, input: DocumentInput & { lienKet?: string }) => {
    if (isBackend()) {
      await apiClient.request(`/documents/${matl}`, { method: 'PATCH', body: JSON.stringify(input) })
      return
    }
    mockChange(matl, () => input)
  },

  remove: async (matl: number) => {
    if (isBackend()) {
      await apiClient.request(`/documents/${matl}`, { method: 'DELETE' })
      return
    }
    mockDocs = mockDocs.filter((d) => d.matl !== matl)
  },

  download: async (matl: number, version: number): Promise<Blob> => {
    if (isBackend()) return apiClient.requestBlob(`/documents/${matl}/download?version=${version}`)
    const blob = mockFiles.get(`${matl}/${version}`)
    if (!blob) throw new Error('Không tìm thấy file')
    return blob
  },
}
