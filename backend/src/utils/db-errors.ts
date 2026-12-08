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
 * Gọi trong `catch` trước khi rơi về bộ nhớ tạm: nếu CSDL từ chối dữ liệu thì phải báo lỗi,
 * không được ghi vào bộ nhớ rồi trả về "thành công".
 */
export function throwIfRejectedByDb(err: unknown): void {
  if (!isRejectedByDb(err)) return;
  if (sqlState(err) === "23505") throw new AppError("Dữ liệu đã tồn tại", 409);
  throw new AppError("Dữ liệu vi phạm ràng buộc của cơ sở dữ liệu", 400);
}
