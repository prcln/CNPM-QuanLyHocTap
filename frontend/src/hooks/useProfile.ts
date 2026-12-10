import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { studentApi } from '@/api/studentApi'
import { studentQueryKeys } from './queryKeys'
import { useAuth } from './useAuth'
import type { StudentProfileUpdate } from '@/types/student'

export const useProfile = (enabled = true) => {
  return useQuery({
    queryKey: studentQueryKeys.profile.me(),
    queryFn: ({ signal }) => studentApi.profile.getMe(signal),
    enabled,
    staleTime: 1000 * 60 * 2,
  })
}

export const useUpdateProfile = () => {
  const queryClient = useQueryClient()
  const { syncUserProfile } = useAuth()

  return useMutation({
    mutationFn: (updates: StudentProfileUpdate) => studentApi.profile.updateMe(updates),
    onSuccess: (saved) => {
      queryClient.setQueryData(studentQueryKeys.profile.me(), saved)
      queryClient.invalidateQueries({ queryKey: studentQueryKeys.profile.all })
      syncUserProfile({
        fullName: saved.hoten,
        email: saved.email || undefined,
        faculty: saved.truong || undefined,
      })
    },
  })
}
