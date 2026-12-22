import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { documentApi, type DocumentInput, type LinkInput } from '@/api/documentApi'
import { studentQueryKeys } from './queryKeys'

export const useDocumentFolders = () =>
  useQuery({
    queryKey: studentQueryKeys.documents.folders(),
    queryFn: ({ signal }) => documentApi.listFolders(signal),
  })

export const useDocuments = (search: string, classId: string, folder: string) =>
  useQuery({
    queryKey: studentQueryKeys.documents.list(search, classId, folder),
    queryFn: ({ signal }) => documentApi.list(search, classId, folder, signal),
    placeholderData: keepPreviousData,
  })

export const useDocumentMutations = () => {
  const queryClient = useQueryClient()
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: studentQueryKeys.documents.all })

  return {
    create: useMutation({
      mutationFn: ({ file, input }: { file: File; input: DocumentInput }) => documentApi.create(file, input),
      onSuccess,
    }),
    createLink: useMutation({ mutationFn: (input: LinkInput) => documentApi.createLink(input), onSuccess }),
    addVersion: useMutation({
      mutationFn: ({ matl, file }: { matl: number; file: File }) => documentApi.addVersion(matl, file),
      onSuccess,
    }),
    update: useMutation({
      mutationFn: ({ matl, input }: { matl: number; input: DocumentInput & { lienKet?: string } }) => documentApi.update(matl, input),
      onSuccess,
    }),
    remove: useMutation({ mutationFn: (matl: number) => documentApi.remove(matl), onSuccess }),
    saveFolder: useMutation({
      mutationFn: ({ matm, ten }: { matm?: number; ten: string }) =>
        matm ? documentApi.renameFolder(matm, ten) : documentApi.createFolder(ten),
      onSuccess,
    }),
    removeFolder: useMutation({ mutationFn: (matm: number) => documentApi.removeFolder(matm), onSuccess }),
  }
}
