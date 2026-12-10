import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { studentApi } from '@/api/studentApi'
import { studentQueryKeys } from './queryKeys'
import type { GradeScores } from '@/types/student'

export const useGrades = () => {
  return useQuery({
    queryKey: studentQueryKeys.grades.list(),
    queryFn: ({ signal }) => studentApi.grades.getAll(signal),
    staleTime: 1000 * 60 * 2,
  })
}

export const useGpa = (semester?: string) => {
  return useQuery({
    queryKey: studentQueryKeys.grades.gpa(semester),
    queryFn: ({ signal }) => studentApi.grades.getGpa(semester, signal),
    staleTime: 1000 * 60 * 2,
  })
}

export const useCpa = () => {
  return useQuery({
    queryKey: studentQueryKeys.grades.cpa(),
    queryFn: ({ signal }) => studentApi.grades.getCpa(signal),
    staleTime: 1000 * 60 * 2,
  })
}

const useInvalidateGrades = () => {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: studentQueryKeys.grades.all })
    queryClient.invalidateQueries({ queryKey: studentQueryKeys.stats.all })
    queryClient.invalidateQueries({ queryKey: studentQueryKeys.courses.all })
  }
}

export const useUpdateGradeRecord = () => {
  const invalidate = useInvalidateGrades()
  return useMutation({
    mutationFn: ({ classId, scores }: { classId: string; scores: GradeScores }) =>
      studentApi.grades.update(classId, scores),
    onSuccess: invalidate,
  })
}

export const useDeleteGradeRecord = () => {
  const invalidate = useInvalidateGrades()
  return useMutation({
    mutationFn: (classId: string) => studentApi.grades.delete(classId),
    onSuccess: invalidate,
  })
}
