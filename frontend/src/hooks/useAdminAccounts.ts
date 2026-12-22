import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { adminApi, type AccountPatch, type NewAccountInput } from '@/api/adminApi'

const KEY = ['admin', 'accounts'] as const

export const useAdminAccounts = (page: number) =>
  useQuery({
    queryKey: [...KEY, page],
    queryFn: ({ signal }) => adminApi.list(page, signal),
    placeholderData: keepPreviousData,
  })

export const useAdminAccountMutations = () => {
  const queryClient = useQueryClient()
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: KEY })
  return {
    create: useMutation({ mutationFn: (input: NewAccountInput) => adminApi.create(input), onSuccess }),
    update: useMutation({
      mutationFn: ({ matk, patch }: { matk: number; patch: AccountPatch }) => adminApi.update(matk, patch),
      onSuccess,
    }),
    remove: useMutation({ mutationFn: (matk: number) => adminApi.remove(matk), onSuccess }),
  }
}
