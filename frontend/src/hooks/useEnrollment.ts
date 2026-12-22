import { useQuery } from '@tanstack/react-query'
import { enrollmentApi } from '@/api/enrollmentApi'
import { studentQueryKeys } from './queryKeys'

export const useMyClasses = () =>
  useQuery({
    queryKey: studentQueryKeys.enrollment.classes(),
    queryFn: () => enrollmentApi.getMyClasses(),
    staleTime: 1000 * 60 * 5,
  })

export const useMySchedule = () =>
  useQuery({
    queryKey: studentQueryKeys.enrollment.schedule(),
    queryFn: () => enrollmentApi.getMySchedule(),
    staleTime: 1000 * 60 * 5,
  })
