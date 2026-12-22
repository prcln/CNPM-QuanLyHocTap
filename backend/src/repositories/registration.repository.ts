import { db } from "../db/index.js";
import { taiKhoan, sinhVien, giangVien } from "../db/schema.js";
import { throwIfRejectedByDb } from "../utils/db-errors.js";
import { accountRepository, AccountData } from "./account.repository.js";
import { studentRepository } from "./student.repository.js";
import { lecturerRepository } from "./lecturer.repository.js";

export type NewProfile =
  | { kind: "SV"; masv: number; hoten: string; email?: string | null; lop?: string | null; khoa?: number | null; chuong_trinh?: string | null; truong?: string | null; gioiTinh?: string | null }
  | { kind: "GV"; magv: number; hoten: string; email?: string | null; truong?: string | null; gioiTinh?: string | null };

/**
 * Tạo tài khoản và hồ sơ trong MỘT transaction: lỗi giữa chừng không để lại tài khoản thiếu hồ sơ.
 * Lỗi ràng buộc -> 400/409; mất CSDL -> 503 (trừ test/demo, khi đó ghi tạm vào bộ nhớ và hoàn tác nếu lỗi).
 */
export async function createAccountWithProfile(
  account: { username: string; password: string; role: string },
  profile?: NewProfile,
): Promise<AccountData> {
  try {
    return await db.transaction(async (tx) => {
      const [created] = await tx.insert(taiKhoan).values(account).returning();
      if (profile?.kind === "SV") {
        const { kind: _k, ...rest } = profile;
        await tx.insert(sinhVien).values({ ...rest, matk: created.matk });
      } else if (profile?.kind === "GV") {
        const { kind: _k, ...rest } = profile;
        await tx.insert(giangVien).values({ ...rest, matk: created.matk });
      }
      return created as AccountData;
    });
  } catch (err) {
    throwIfRejectedByDb(err);
  }

  const created = await accountRepository.create(account);
  try {
    if (profile?.kind === "SV") {
      const { kind: _k, ...rest } = profile;
      await studentRepository.create({ ...rest, matk: created.matk } as never);
    } else if (profile?.kind === "GV") {
      const { kind: _k, ...rest } = profile;
      await lecturerRepository.create({ ...rest, matk: created.matk } as never);
    }
  } catch (err) {
    await accountRepository.softDelete(created.matk);
    throw err;
  }
  return created;
}
