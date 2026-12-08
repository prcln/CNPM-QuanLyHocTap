import { useState, type FormEvent } from 'react'
import { Folder, FolderPlus, Pencil, Trash2 } from 'lucide-react'
import type { DocumentFolder } from '@/api/documentApi'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useConfirm, useToast } from '@/components/shared'
import { useDocumentMutations } from '@/hooks/useDocuments'

interface Props {
  folders: DocumentFolder[]
  /** '' = tất cả, 'none' = chưa phân loại, còn lại là mã thư mục */
  selected: string
  onSelect: (folder: string) => void
}

export function FolderBar({ folders, selected, onSelect }: Props) {
  const { toast } = useToast()
  const confirm = useConfirm()
  const { saveFolder, removeFolder } = useDocumentMutations()
  // null = không nhập; matm rỗng = tạo mới
  const [draft, setDraft] = useState<{ matm?: number; ten: string } | null>(null)
  const current = folders.find((f) => String(f.matm) === selected)

  const save = async (event: FormEvent) => {
    event.preventDefault()
    const ten = draft?.ten.trim()
    if (!ten) return
    try {
      await saveFolder.mutateAsync({ matm: draft?.matm, ten })
      setDraft(null)
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const remove = async (folder: DocumentFolder) => {
    const ok = await confirm({
      title: 'Xóa thư mục',
      description: `Xóa thư mục "${folder.ten}"? ${folder.soTaiLieu} tài liệu bên trong được giữ lại ở "Chưa phân loại".`,
      confirmText: 'Xóa thư mục',
      variant: 'warning',
    })
    if (!ok) return
    try {
      await removeFolder.mutateAsync(folder.matm)
      onSelect('')
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const chip = (value: string, label: string) => (
    <Button
      key={value}
      variant={selected === value ? 'default' : 'outline'}
      size="sm"
      className="gap-1.5"
      aria-pressed={selected === value}
      onClick={() => onSelect(value)}
    >
      {value && value !== 'none' && <Folder className="h-3.5 w-3.5" />}
      {label}
    </Button>
  )

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chip('', 'Tất cả')}
      {folders.length > 0 && chip('none', 'Chưa phân loại')}
      {folders.map((f) => chip(String(f.matm), `${f.ten} (${f.soTaiLieu})`))}

      {draft ? (
        <form onSubmit={save} className="flex items-center gap-1.5">
          <Input
            autoFocus
            aria-label="Tên thư mục"
            placeholder="Tên thư mục"
            maxLength={100}
            className="h-7 w-44"
            value={draft.ten}
            onChange={(e) => setDraft({ ...draft, ten: e.target.value })}
            onKeyDown={(e) => e.key === 'Escape' && setDraft(null)}
          />
          <Button type="submit" size="sm" disabled={saveFolder.isPending || !draft.ten.trim()}>
            Lưu
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setDraft(null)}>
            Hủy
          </Button>
        </form>
      ) : (
        <>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setDraft({ ten: '' })}>
            <FolderPlus className="h-4 w-4" />
            Thư mục mới
          </Button>
          {current && (
            <>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Đổi tên thư mục ${current.ten}`}
                title="Đổi tên thư mục"
                onClick={() => setDraft({ matm: current.matm, ten: current.ten })}
              >
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Xóa thư mục ${current.ten}`}
                title="Xóa thư mục"
                onClick={() => remove(current)}
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </>
          )}
        </>
      )}
    </div>
  )
}
