import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { studentApi } from '@/api/studentApi'
import { studentQueryKeys } from './queryKeys'
import type { Assignment, AssignmentFilters, GroupMember } from '@/types/student'

export const useAssignments = (filters?: AssignmentFilters) => {
  return useQuery({
    queryKey: studentQueryKeys.assignments.list(filters),
    queryFn: () => studentApi.assignments.getAll(filters),
    staleTime: 1000 * 60 * 2,
  })
}

export const useCreateAssignment = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Omit<Assignment, 'id' | 'createdAt'>) =>
      studentApi.assignments.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentQueryKeys.assignments.all })
      queryClient.invalidateQueries({ queryKey: studentQueryKeys.stats.all })
    },
  })
}

export const useUpdateAssignment = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      id,
      updates,
    }: {
      id: string
      updates: Partial<Omit<Assignment, 'id' | 'createdAt'>>
    }) => studentApi.assignments.update(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentQueryKeys.assignments.all })
      queryClient.invalidateQueries({ queryKey: studentQueryKeys.stats.all })
    },
  })
}

export const useToggleAssignmentStatus = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => studentApi.assignments.toggleStatus(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentQueryKeys.assignments.all })
      queryClient.invalidateQueries({ queryKey: studentQueryKeys.stats.all })
    },
  })
}

export const useDeleteAssignment = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => studentApi.assignments.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentQueryKeys.assignments.all })
      queryClient.invalidateQueries({ queryKey: studentQueryKeys.stats.all })
    },
  })
}

// Assignment Groups Hooks
export const useAssignmentGroups = (mabt?: string | number) => {
  return useQuery({
    queryKey: studentQueryKeys.assignments.groups(mabt),
    queryFn: () => (mabt ? studentApi.assignments.getGroups(mabt) : Promise.resolve([])),
    enabled: !!mabt,
    staleTime: 1000 * 30,
  })
}

export const useCreateAssignmentGroup = (mabt?: string | number) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { deTai: string; masv?: number }) => {
      if (!mabt) throw new Error('Mã bài tập không hợp lệ')
      return studentApi.assignments.createGroup(mabt, data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentQueryKeys.assignments.groups(mabt) })
    },
  })
}

export const useUpdateAssignmentGroup = (mabt?: string | number) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ manhom, deTai }: { manhom: number; deTai: string }) =>
      studentApi.assignments.updateGroup(manhom, { deTai }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentQueryKeys.assignments.groups(mabt) })
    },
  })
}

export const useDeleteAssignmentGroup = (mabt?: string | number) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (manhom: number) => studentApi.assignments.deleteGroup(manhom),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentQueryKeys.assignments.groups(mabt) })
    },
  })
}

export const useJoinAssignmentGroup = (mabt?: string | number) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      manhom,
      masv,
      memberInfo,
    }: {
      manhom: number
      masv: number
      memberInfo?: Partial<GroupMember>
    }) => studentApi.assignments.addMember(manhom, masv, memberInfo),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentQueryKeys.assignments.groups(mabt) })
    },
  })
}

export const useLeaveAssignmentGroup = (mabt?: string | number) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ manhom, masv }: { manhom: number; masv: number }) =>
      studentApi.assignments.removeMember(manhom, masv),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentQueryKeys.assignments.groups(mabt) })
    },
  })
}
