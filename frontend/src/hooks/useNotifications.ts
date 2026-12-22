import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { studentApi } from '@/api/studentApi'
import { studentQueryKeys } from './queryKeys'
import type { ReminderSettings } from '@/types/student'

export const useNotifications = (enabled = true, unreadOnly = false) => {
  return useQuery({
    queryKey: studentQueryKeys.notifications.list(unreadOnly),
    queryFn: ({ signal }) => studentApi.notifications.list(unreadOnly, signal),
    enabled,
    staleTime: 1000 * 30,
    refetchInterval: 1000 * 60,
  })
}

export const useReminderSettings = (enabled = true) => {
  return useQuery({
    queryKey: studentQueryKeys.notifications.settings(),
    queryFn: ({ signal }) => studentApi.notifications.getSettings(signal),
    enabled,
    staleTime: 1000 * 60 * 5,
  })
}

export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (matb: number) => studentApi.notifications.markRead(matb),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentQueryKeys.notifications.all })
    },
  })
}

export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => studentApi.notifications.markAllRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentQueryKeys.notifications.all })
    },
  })
}

export const useUpdateReminderSettings = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (patch: Partial<ReminderSettings>) => studentApi.notifications.updateSettings(patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentQueryKeys.notifications.all })
      queryClient.invalidateQueries({ queryKey: studentQueryKeys.assignments.all })
    },
  })
}
