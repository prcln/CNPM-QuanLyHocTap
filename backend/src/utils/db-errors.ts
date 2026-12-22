import { AppError } from "./response.utils.js";

/** Mã SQLSTATE của PostgreSQL (drizzle bọc lỗi gốc trong `cause`). */
function sqlState(err: unknown): string | undefined {
  const e = err as { code?: unknown; cause?: { code?: unknown } } | null;
  const code = e?.cause?.code ?? e?.code;
  return typeof code === "string" && /^[0-9A-Z]{5}$/.test(code) ? code : undefined;
}

/** Lớp 22 = dữ liệu sai, lớp 23 = vi phạm ràng buộc: CSDL vẫn sống và đã từ chối. */
export function isRejectedByDb(err: unknown): boolean {
  return /^2[23]/.test(sqlState(err) ?? "");
}

/**
 * Phản hồi SQLSTATE lớp 22/23/42 chứng tỏ PostgreSQL vẫn đang kết nối và phản hồi truy vấn,
 * không được mở circuit breaker toàn cục của CSDL.
 */
export function isDbAliveError(err: unknown): boolean {
  return /^(2[23]|42)/.test(sqlState(err) ?? "");
}

/**
 * Gọi trong `catch` trước khi rơi về bộ nhớ tạm: nếu CSDL từ chối dữ liệu thì phải báo lỗi,
 * không được ghi vào bộ nhớ rồi trả về "thành công".
 */
export function throwIfRejectedByDb(err: unknown): void {
  if (isRejectedByDb(err)) {
    if (sqlState(err) === "23505") throw new AppError("Dữ liệu đã tồn tại", 409);
    throw new AppError("Dữ liệu vi phạm ràng buộc của cơ sở dữ liệu", 400);
  }
  // Mất kết nối CSDL: chỉ test hoặc chế độ demo mới được ghi tạm vào bộ nhớ
  if (!isMemoryFallbackAllowed()) {
    throw new AppError("Cơ sở dữ liệu chưa sẵn sàng, chưa thể lưu thay đổi. Vui lòng thử lại sau.", 503);
  }
}

/** Bộ nhớ tạm chỉ dùng khi chạy test (NODE_ENV=test) hoặc bật rõ chế độ demo (ALLOW_MEMORY_FALLBACK=true). */
export function isMemoryFallbackAllowed(): boolean {
  return process.env.NODE_ENV === "test" || process.env.ALLOW_MEMORY_FALLBACK === "true";
}
