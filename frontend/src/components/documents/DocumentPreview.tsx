import { useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download, X } from 'lucide-react'
import { documentApi, type DocumentVersion } from '@/api/documentApi'
import { Button } from '@/components/ui/button'
import { ErrorState, LoadingState } from '@/components/shared'
import { studentQueryKeys } from '@/hooks/queryKeys'
import { previewType } from '@/lib/documents'

const MAX_TEXT = 200_000

export interface PreviewTarget {
  matl: number
  ten: string
  version: DocumentVersion
}

interface Props {
  target: PreviewTarget
  onDownload: () => void
  onClose: () => void
}

export function DocumentPreview({ target, onDownload, onClose }: Props) {
  const { matl, ten, version } = target
  const type = previewType(version.tenFile)!

  const { data, error, refetch, isFetching } = useQuery({
    queryKey: studentQueryKeys.documents.preview(matl, version.soPhienBan),
    queryFn: async () => {
      const raw = await documentApi.download(matl, version.soPhienBan)
      const blob = new Blob([raw], { type: type.mime })
      return { blob, text: type.kind === 'text' ? await blob.text() : '' }
    },
    gcTime: 0, // không giữ file trong bộ nhớ sau khi đóng
  })

  // Object URL sống đúng bằng phần tử hiển thị nó (ref cleanup của React 19)
  const blob = data?.blob
  const attach = useCallback(
    (element: HTMLImageElement | HTMLIFrameElement | null) => {
      if (!element || !blob) return
      const url = URL.createObjectURL(blob)
      element.src = url
      return () => URL.revokeObjectURL(url)
    },
    [blob]
  )

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4"
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Xem trước ${ten}`}
        className="flex h-[90vh] w-full max-w-4xl flex-col rounded-2xl border bg-card shadow-xl"
      >
        <div className="flex items-center gap-3 border-b p-3">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{ten}</p>
            <p className="truncate text-xs text-muted-foreground">
              v{version.soPhienBan} · {version.tenFile}
            </p>
          </div>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={onDownload}>
            <Download className="h-4 w-4" />
            Tải xuống
          </Button>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Đóng" autoFocus>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="min-h-0 flex-1 overflow-auto p-3">
          {error ? (
            <ErrorState message={(error as Error).message} onRetry={() => refetch()} isRetrying={isFetching} />
          ) : !data ? (
            <LoadingState type="spinner" />
          ) : type.kind === 'image' ? (
            <img ref={attach} alt={ten} className="mx-auto max-h-full max-w-full object-contain" />
          ) : type.kind === 'pdf' ? (
            <iframe ref={attach} title={ten} className="h-full w-full rounded-lg border" />
          ) : (
            <>
              <pre className="whitespace-pre-wrap break-words text-sm">{data.text.slice(0, MAX_TEXT)}</pre>
              {data.text.length > MAX_TEXT && (
                <p className="pt-2 text-xs text-muted-foreground">Chỉ hiển thị phần đầu. Tải xuống để xem toàn bộ.</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
