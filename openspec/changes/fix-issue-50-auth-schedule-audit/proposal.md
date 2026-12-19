# Proposal: Khôi phục mật khẩu, Ghi nhớ đăng nhập, lịch lớp tự tạo và thư viện có lỗ hổng (Issue #50)

## User Value & Problem
- **Quên mật khẩu:** Hiện tại chỉ hiển thị thông tin liên hệ, cần cung cấp luồng khôi phục mật khẩu (hoặc form đặt lại mật khẩu).
- **Ghi nhớ đăng nhập:** Bỏ chọn "Ghi nhớ đăng nhập" vẫn lưu token vào `localStorage`. Cần chuyển sang dùng `sessionStorage` khi không chọn `rememberMe`.
- **Lịch lớp tự tạo:** Sinh viên tự tạo lớp nhưng chưa thêm được lịch học, khiến lớp không xuất hiện trên thời khóa biểu. Cần bổ sung tính năng thêm lịch cho lớp tự tạo kèm kiểm tra trùng lịch.
- **Lỗ hổng bảo mật npm audit:** `shadcn` đang nằm trong `dependencies` gây cảnh báo bảo mật. Cần chuyển `shadcn` sang `devDependencies` và cập nhật các gói phụ thuộc.

## Proposed Changes
1. **Password Recovery:** Bổ sung modal hoặc form "Quên mật khẩu" cho phép gửi yêu cầu khôi phục/đặt lại mật khẩu.
2. **Remember Me:** Cập nhật `AuthContext.tsx` để lưu thông tin vào `sessionStorage` thay vì `localStorage` khi `rememberMe` là `false`.
3. **Custom Class Schedule:** Bổ sung chức năng thêm lịch học cho lớp tự tạo (`MyClassesView` / class modals) với validation kiểm tra trùng lịch.
4. **Dependencies & Security:** Di chuyển `shadcn` từ `dependencies` sang `devDependencies` trong `frontend/package.json` và kiểm tra `npm audit`.

## Acceptance Criteria
- Người dùng quên mật khẩu có thể thực hiện khôi phục theo luồng đã định.
- Bỏ chọn "Ghi nhớ đăng nhập" không giữ phiên sau khi đóng trình duyệt (dùng `sessionStorage`).
- Lớp tự tạo hiển thị đầy đủ lịch học trên thời khóa biểu và kiểm tra trùng lịch chính xác.
- `npm audit --omit=dev` không còn lỗi high/critical; lint, test và build thành công.
