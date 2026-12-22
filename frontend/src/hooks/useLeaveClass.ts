import { useMutation, useQueryClient } from '@tanstack/react-query'
import { classApi } from '@/api/classApi'

/** Bỏ môn học làm đổi lớp, điểm, bài tập và thống kê nên làm mới toàn bộ. */
export const useLeaveClass = () => {
  const queryClient = useQueryClient()
  return useMutation({ mutationFn: classApi.leave, onSuccess: () => queryClient.invalidateQueries() })
}
