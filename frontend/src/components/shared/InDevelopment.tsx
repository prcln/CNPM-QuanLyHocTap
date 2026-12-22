import { Construction } from 'lucide-react'

// Đánh dấu chức năng nằm ngoài MVP. Khi hoàn thiện, xoá file này rồi sửa các chỗ tsc báo lỗi.

export function InDevelopmentBadge() {
  return (
    <span className="inline-block rounded-full bg-amber-500/15 px-1.5 py-0.5 align-middle text-[10px] font-semibold normal-case tracking-normal whitespace-nowrap text-amber-700 dark:text-amber-400">
      Đang phát triển
    </span>
  )
}

export function InDevelopmentNotice() {
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4"
    >
      <Construction className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
      <div className="space-y-1">
        <p className="text-sm font-bold text-foreground">Chức năng đang phát triển</p>
        <p className="text-sm text-muted-foreground">
          Hoạt động ngoại khóa và điểm rèn luyện chưa thuộc phiên bản hiện tại. Dữ liệu và thao tác
          đăng ký trên trang này chỉ mang tính minh họa, không có giá trị chính thức.
        </p>
      </div>
    </div>
  )
}
