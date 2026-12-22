import React from 'react'
import { Heart } from 'lucide-react'

export const Footer: React.FC = () => {
  return (
    <footer className="w-full border-t bg-muted/20 text-muted-foreground transition-colors">
      <div className="container mx-auto max-w-7xl px-4 py-10 sm:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          {/* Brand info */}
          <div className="space-y-3.5 max-w-md">
            <div className="flex items-center gap-3">
              <img
                src="/logo-icon.png"
                alt="Logo CNPM QLHT"
                className="h-9 w-auto object-contain shrink-0 drop-shadow-xs"
              />
              <span className="font-bold text-base text-foreground tracking-tight">
                CNPM • Quản Lý Học Tập
              </span>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground/90">
              Nền tảng hỗ trợ sinh viên lập kế hoạch học tập, quản lý tiến độ tín chỉ, hạn chót bài tập và theo dõi điểm số GPA/CPA chuẩn quy chế đào tạo đại học.
            </p>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground/75">
              <span>Được xây dựng với</span>
              <Heart className="h-3.5 w-3.5 text-rose-500 fill-rose-500 inline" />
              <span>cho cộng đồng sinh viên công nghệ</span>
            </div>
          </div>

          {/* Tài liệu quy chế */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Tài Liệu Quy Chế
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <a href="#quyche" className="hover:text-foreground transition-colors">
                  Quy định thang điểm 4 & 10
                </a>
              </li>
              <li>
                <a href="#quyche" className="hover:text-foreground transition-colors">
                  Điều kiện xét học bổng
                </a>
              </li>
              <li>
                <a href="#quyche" className="hover:text-foreground transition-colors">
                  Cảnh báo học tập & Tín chỉ
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-foreground transition-colors">
                  Câu hỏi thường gặp (FAQ)
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t pt-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground/75">
          <p>© 2026 Dự Án CNPM - Nhóm Quản Lý Học Tập Sinh Viên. Mọi quyền được bảo lưu.</p>
        </div>
      </div>
    </footer>
  )
}
