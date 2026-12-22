import { useQuery } from '@tanstack/react-query'
import { scheduleApi } from '@/api/scheduleApi'
import type { UserRole } from '@/types/auth'
import { studentQueryKeys } from './queryKeys'

export const useSchedule = (role: UserRole | undefined) =>
  useQuery({
    queryKey: studentQueryKeys.schedule.sessions(role),
    queryFn: () => scheduleApi.getSchedule(role),
  })

export const useSemesters = () =>
  useQuery({
    queryKey: studentQueryKeys.schedule.semesters(),
    queryFn: () => scheduleApi.getSemesters(),
  })
