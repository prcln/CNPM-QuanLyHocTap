import { useRef, useState, type ChangeEvent } from 'react'
import { Download, ExternalLink, Eye, FileText, History, Link2, Pencil, Search, Trash2, Upload } from 'lucide-react'
import { documentApi, type StudyDocument } from '@/api/documentApi'
import { apiClient } from '@/api/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { EmptyState, ErrorState, LoadingState, useConfirm, useToast } from '@/components/shared'
import { useDocumentFolders, useDocumentMutations, useDocuments } from '@/hooks/useDocuments'
import { useMyClasses } from '@/hooks/useEnrollment'
import { ALLOWED_EXTENSIONS, checkFile, formatSize, previewType } from '@/lib/documents'
import { DocumentFormModal, SELECT_CLASS } from './DocumentFormModal'
import { DocumentPreview, type PreviewTarget } from './DocumentPreview'
import { FolderBar } from './FolderBar'

const formatDate = (iso: string) => new Date(iso).toLocaleDateString('vi-VN')

export function DocumentList() {
  const { toast } = useToast()
  const confirm = useConfirm()
  const { addVersion, remove } = useDocumentMutations()
  const { data: classes = [] } = useMyClasses()

  const [search, setSearch] = useState('')
  const [classId, setClassId] = useState('')
  const debounce = useRef<number | undefined>(undefined)
  const [folder, setFolder] = useState('')
  const { data: folders = [] } = useDocumentFolders()
  const { data: documents, isLoading, error, refetch, isFetching } = useDocuments(search, classId, folder)
  const [preview, setPreview] = useState<PreviewTarget | null>(null)
  const isFiltered = Boolean(search || classId)

  // undefined = đóng, null = tải mới
  const [editing, setEditing] = useState<StudyDocument | null | undefined>(undefined)
  const [historyOf, setHistoryOf] = useState<number | null>(null)

  const onSearch = (value: string) => {
    window.clearTimeout(debounce.current)
    debounce.current = window.setTimeout(() => setSearch(value.trim()), 300)
  }

  const fail = (err: unknown) => toast.error((err as Error).message)

  const download = async (matl: number, version: number, fileName: string) => {
    try {
      const url = URL.createObjectURL(await documentApi.download(matl, version))
      const link = Object.assign(window.document.createElement('a'), { href: url, download: fileName })
      link.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      fail(err)
    }
  }

  const uploadVersion = async (matl: number, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = '' // cho phép chọn lại đúng file đó sau khi lỗi
    if (!file) return
    const problem = checkFile(file)
    if (problem) return fail(new Error(problem))
    try {
      await addVersion.mutateAsync({ matl, file })
      toast.success('Đã tải lên phiên bản mới')
    } catch (err) {
      fail(err)
    }
  }

  const removeDocument = async (doc: StudyDocument) => {
    const ok = await confirm({
      title: 'Xóa tài liệu',
      description: doc.lienKet
        ? `Xóa liên kết "${doc.ten}" khỏi danh sách của bạn?`
        : `Xóa "${doc.ten}" cùng ${doc.versions.length} phiên bản khỏi danh sách của bạn?`,
      confirmText: 'Xóa',
      variant: 'danger',
    })
    if (!ok) return
    try {
      await remove.mutateAsync(doc.matl)
      toast.success('Đã xóa tài liệu')
    } catch (err) {
      fail(err)
    }
  }

  const classCode = (malh: number | null) => classes.find((c) => c.classId === String(malh))?.code

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tài liệu học tập</h1>
          <p className="text-sm text-muted-foreground">Tệp hoặc liên kết học tập, chỉ mình bạn xem được.</p>
        </div>
        <Button onClick={() => setEditing(null)} className="gap-1.5">
          <Upload className="h-4 w-4" />
          Thêm tài liệu
        </Button>
      </div>

      {apiClient.getMode() === 'mock' && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          Đang dùng dữ liệu mẫu: tài liệu sẽ mất khi tải lại trang.
        </p>
      )}

      <FolderBar folders={folders} selected={folder} onSelect={setFolder} />

      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-56 flex-1">
          <Search className="absolute left-2.5 top-2 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Tìm tài liệu"
            placeholder="Tìm theo tên, mô tả, tên file hoặc liên kết"
            className="pl-8"
            onChange={(e) => onSearch(e.target.value)}
          />
        </div>
        <select
          aria-label="Lọc theo lớp"
          className={SELECT_CLASS}
          value={classId}
          onChange={(e) => setClassId(e.target.value)}
        >
          <option value="">Tất cả lớp</option>
          {classes.map((c) => (
            <option key={c.classId} value={c.classId}>
              {c.code} - {c.name}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <LoadingState type="spinner" />
      ) : error ? (
        <ErrorState message={(error as Error).message} onRetry={() => refetch()} isRetrying={isFetching} />
      ) : !documents?.length ? (
        <EmptyState
          icon={FileText}
          title={
            isFiltered ? 'Không tìm thấy tài liệu phù hợp' : folder ? 'Thư mục này đang trống' : 'Bạn chưa có tài liệu nào'
          }
          description={
            isFiltered ? 'Thử từ khóa khác hoặc bỏ bộ lọc lớp.' : 'Tải lên hoặc lưu liên kết giáo trình, slide, ghi chú của bạn.'
          }
        />
      ) : (
        <ul className="divide-y rounded-2xl border bg-card">
          {documents.map((doc) => (
            <li key={doc.matl} className="space-y-2 p-3 sm:px-4">
              <div className="flex flex-wrap items-center gap-3">
                {doc.lienKet ? (
                  <Link2 className="h-5 w-5 shrink-0 text-primary" />
                ) : (
                  <FileText className="h-5 w-5 shrink-0 text-primary" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{doc.ten}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {[!folder && folders.find((f) => f.matm === doc.matm)?.ten, classCode(doc.malh), ...(doc.latest ? [doc.latest.tenFile, formatSize(doc.latest.kichThuoc)] : [doc.lienKet]), formatDate(doc.updatedAt)]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {doc.moTa && <p className="truncate text-xs text-muted-foreground">{doc.moTa}</p>}
                </div>
                <div className="flex items-center gap-1">
                  {doc.lienKet && (
                    <Button variant="ghost" size="icon" asChild title="Mở liên kết">
                      <a
                        href={doc.lienKet}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Mở liên kết ${doc.ten}`}
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </Button>
                  )}
                  {doc.latest && previewType(doc.latest.tenFile) && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Xem trước ${doc.ten}`}
                      title="Xem trước"
                      onClick={() => setPreview({ matl: doc.matl, ten: doc.ten, version: doc.latest! })}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  )}
                  {doc.latest && (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Tải xuống ${doc.ten}`}
                        title="Tải xuống"
                        onClick={() => download(doc.matl, doc.latest!.soPhienBan, doc.latest!.tenFile)}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1"
                        aria-expanded={historyOf === doc.matl}
                        title="Lịch sử phiên bản"
                        onClick={() => setHistoryOf(historyOf === doc.matl ? null : doc.matl)}
                      >
                        <History className="h-4 w-4" />v{doc.latest.soPhienBan}
                      </Button>
                    </>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Sửa ${doc.ten}`}
                    title="Sửa thông tin"
                    onClick={() => setEditing(doc)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Xóa ${doc.ten}`}
                    title="Xóa"
                    onClick={() => removeDocument(doc)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>

              {doc.latest && historyOf === doc.matl && (
                <div className="space-y-1 rounded-xl bg-muted/50 p-3 text-xs">
                  {doc.versions.map((v) => (
                    <div key={v.soPhienBan} className="flex items-center justify-between gap-2">
                      <span className="truncate">
                        v{v.soPhienBan} · {v.tenFile} · {formatSize(v.kichThuoc)} · {formatDate(v.createdAt)}
                      </span>
                      <span className="flex shrink-0">
                        {previewType(v.tenFile) && (
                          <Button
                            variant="link"
                            size="sm"
                            onClick={() => setPreview({ matl: doc.matl, ten: doc.ten, version: v })}
                          >
                            Xem
                          </Button>
                        )}
                        <Button variant="link" size="sm" onClick={() => download(doc.matl, v.soPhienBan, v.tenFile)}>
                          Tải
                        </Button>
                      </span>
                    </div>
                  ))}
                  <label className="inline-flex cursor-pointer items-center gap-1.5 pt-1 font-medium text-primary">
                    <Upload className="h-3.5 w-3.5" />
                    {addVersion.isPending ? 'Đang tải lên...' : 'Tải phiên bản mới'}
                    <input
                      type="file"
                      className="sr-only"
                      accept={ALLOWED_EXTENSIONS.join(',')}
                      disabled={addVersion.isPending}
                      onChange={(e) => uploadVersion(doc.matl, e)}
                    />
                  </label>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {editing !== undefined && (
        <DocumentFormModal
          document={editing ?? undefined}
          classes={classes}
          folders={folders}
          defaultFolderId={Number(folder) || undefined}
          onClose={() => setEditing(undefined)}
          onSaved={(message) => toast.success(message)}
        />
      )}

      {preview && (
        <DocumentPreview
          target={preview}
          onDownload={() => download(preview.matl, preview.version.soPhienBan, preview.version.tenFile)}
          onClose={() => setPreview(null)}
        />
      )}
    </div>
  )
}
