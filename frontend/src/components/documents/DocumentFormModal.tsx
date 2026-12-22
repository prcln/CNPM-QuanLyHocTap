import { useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import type { DocumentFolder, StudyDocument } from '@/api/documentApi'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ALLOWED_EXTENSIONS, checkFile, checkLink } from '@/lib/documents'
import type { EnrolledClass } from '@/lib/dashboard'
import { useDocumentMutations } from '@/hooks/useDocuments'

export const SELECT_CLASS =
  'h-8 rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

interface Props {
  /** Không có = tải tài liệu mới; có = sửa thông tin */
  document?: StudyDocument
  classes: EnrolledClass[]
  folders: DocumentFolder[]
  /** Thư mục đang mở, chọn sẵn khi tải mới */
  defaultFolderId?: number
  onClose: () => void
  onSaved: (message: string) => void
}

export function DocumentFormModal({ document, classes, folders, defaultFolderId, onClose, onSaved }: Props) {
  const { create, createLink, update } = useDocumentMutations()
  const [file, setFile] = useState<File | null>(null)
  // Tạo mới chọn tệp hoặc liên kết; sửa thì theo loại của tài liệu
  const [kind, setKind] = useState<'file' | 'link'>(document?.lienKet ? 'link' : 'file')
  const [lienKet, setLienKet] = useState(document?.lienKet ?? '')
  const [ten, setTen] = useState(document?.ten ?? '')
  const [moTa, setMoTa] = useState(document?.moTa ?? '')
  const [classId, setClassId] = useState(document?.malh ? String(document.malh) : '')
  const [folderId, setFolderId] = useState(String((document ? document.matm : defaultFolderId) ?? ''))
  const [error, setError] = useState('')
  const isSaving = create.isPending || createLink.isPending || update.isPending

  const pickFile = (picked: File | null) => {
    const problem = picked ? checkFile(picked) : null
    setError(problem ?? '')
    setFile(problem ? null : picked)
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const input = {
      ten: ten.trim(),
      moTa: moTa.trim(),
      malh: classId ? Number(classId) : null,
      matm: folderId ? Number(folderId) : null,
    }
    try {
      if (document) {
        if (!input.ten) return setError('Tên tài liệu không được để trống')
        if (document.lienKet) {
          const problem = checkLink(lienKet)
          if (problem) return setError(problem)
        }
        await update.mutateAsync({
          matl: document.matl,
          input: document.lienKet ? { ...input, lienKet: lienKet.trim() } : input,
        })
        onSaved('Đã cập nhật tài liệu')
      } else if (kind === 'link') {
        const problem = checkLink(lienKet)
        if (problem) return setError(problem)
        await createLink.mutateAsync({ ...input, lienKet: lienKet.trim() })
        onSaved('Đã lưu liên kết')
      } else {
        if (!file) return setError(error || 'Hãy chọn một file')
        await create.mutateAsync({ file, input })
        onSaved('Đã tải tài liệu lên')
      }
      onClose()
    } catch (err) {
      // Giữ nguyên form để người dùng sửa hoặc thử lại
      setError(
        err instanceof TypeError
          ? 'Mất kết nối khi tải lên. Hãy kiểm tra mạng rồi thử lại.'
          : (err as Error).message
      )
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="document-form-title"
        className="w-full max-w-md space-y-4 rounded-2xl border bg-card p-5 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <h2 id="document-form-title" className="text-lg font-semibold">
            {document ? 'Sửa thông tin tài liệu' : kind === 'link' ? 'Thêm liên kết' : 'Tải tài liệu lên'}
          </h2>
          <Button type="button" variant="ghost" size="icon" onClick={onClose} disabled={isSaving} aria-label="Đóng">
            <X className="h-4 w-4" />
          </Button>
        </div>

        {!document && (
          <div role="group" aria-label="Loại tài liệu" className="flex gap-2">
            {(['file', 'link'] as const).map((value) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={kind === value ? 'default' : 'outline'}
                aria-pressed={kind === value}
                onClick={() => {
                  setKind(value)
                  setError('')
                }}
              >
                {value === 'file' ? 'Tải tệp lên' : 'Liên kết'}
              </Button>
            ))}
          </div>
        )}
        {kind === 'link' && (
          <div className="space-y-1.5">
            <Label htmlFor="document-link">Liên kết (http/https)</Label>
            <Input
              id="document-link"
              type="url"
              value={lienKet}
              maxLength={2048}
              placeholder="https://..."
              onChange={(e) => setLienKet(e.target.value)}
            />
          </div>
        )}
        {!document && kind === 'file' && (
          <div className="space-y-1.5">
            <Label htmlFor="document-file">File (tối đa 10 MB)</Label>
            <Input
              id="document-file"
              type="file"
              accept={ALLOWED_EXTENSIONS.join(',')}
              onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
            />
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="document-name">Tên tài liệu</Label>
          <Input
            id="document-name"
            value={ten}
            maxLength={255}
            placeholder={document ? '' : kind === 'link' ? 'Để trống để dùng tên miền' : 'Để trống để dùng tên file'}
            onChange={(e) => setTen(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="document-description">Mô tả</Label>
          <Input id="document-description" value={moTa} maxLength={2000} onChange={(e) => setMoTa(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="document-folder">Thư mục</Label>
          <select
            id="document-folder"
            className={SELECT_CLASS}
            value={folderId}
            onChange={(e) => setFolderId(e.target.value)}
          >
            <option value="">Chưa phân loại</option>
            {folders.map((f) => (
              <option key={f.matm} value={f.matm}>
                {f.ten}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="document-class">Gắn với lớp học</Label>
          <select
            id="document-class"
            className={SELECT_CLASS}
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
          >
            <option value="">Không gắn lớp</option>
            {classes.map((c) => (
              <option key={c.classId} value={c.classId}>
                {c.code} - {c.name}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
            Hủy
          </Button>
          <Button type="submit" disabled={isSaving}>
            {isSaving ? 'Đang lưu...' : document || kind === 'link' ? 'Lưu' : 'Tải lên'}
          </Button>
        </div>
      </form>
    </div>
  )
}
