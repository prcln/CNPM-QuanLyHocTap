import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { classApi } from '@/api/classApi'

export const useOpenClasses = (enabled: boolean) =>
  useQuery({ queryKey: ['open-classes'], queryFn: ({ signal }) => classApi.getOpen(signal), enabled })

/** Đăng ký/hủy làm đổi lớp, điểm, bài tập và thống kê nên làm mới toàn bộ. */
export const useEnrollment = () => {
  const queryClient = useQueryClient()
  const options = { onSuccess: () => queryClient.invalidateQueries() }
  return {
    register: useMutation({ mutationFn: classApi.register, ...options }),
    unregister: useMutation({ mutationFn: classApi.unregister, ...options }),
  }
}
