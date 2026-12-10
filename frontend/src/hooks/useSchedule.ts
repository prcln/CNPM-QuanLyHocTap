import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { scheduleApi, type SessionInput } from '@/api/scheduleApi'
import type { Semester } from '@/lib/schedule'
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

export const useScheduleClasses = () =>
  useQuery({
    queryKey: studentQueryKeys.schedule.classes(),
    queryFn: () => scheduleApi.getClasses(),
  })

export const useScheduleMutations = () => {
  const queryClient = useQueryClient()
  // Lịch còn hiện ở tổng quan và danh sách lớp
  const onSuccess = () => queryClient.invalidateQueries()

  return {
    saveSession: useMutation({
      mutationFn: ({ malichhoc, malh, input }: { malichhoc?: number; malh: number; input: SessionInput }) =>
        malichhoc ? scheduleApi.updateSession(malichhoc, input) : scheduleApi.createSession(malh, input),
      onSuccess,
    }),
    removeSession: useMutation({ mutationFn: (id: number) => scheduleApi.removeSession(id), onSuccess }),
    saveSemester: useMutation({ mutationFn: (s: Semester) => scheduleApi.saveSemester(s), onSuccess }),
  }
}
