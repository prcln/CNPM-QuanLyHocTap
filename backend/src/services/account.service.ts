import { accountRepository, stripPassword, SafeAccount } from "../repositories/account.repository.js";
import { studentRepository } from "../repositories/student.repository.js";
import { lecturerRepository } from "../repositories/lecturer.repository.js";
import { hashPassword } from "../utils/password.utils.js";
import { refreshTokenRepository } from "../repositories/refreshToken.repository.js";
import { createAccountWithProfile, NewProfile } from "../repositories/registration.repository.js";
import { AppError } from "../utils/response.utils.js";
import { parseLecturerInput, parsePassword, parseRole, parseStudentInput, parseUsername } from "../utils/profile-input.js";

export class AccountService {
  async getMe(matk: number) {
    const account = await accountRepository.findById(matk);
    if (!account) return null;

    let profile = null;
    if (account.role === "SV") {
      profile = await studentRepository.findByMatk(matk);
    } else if (account.role === "GV") {
      profile = await lecturerRepository.findByMatk(matk);
    }

    return {
      matk: account.matk,
      username: account.username,
      role: account.role,
      profile,
      createdAt: account.createdAt,
    };
  }

  async getAccounts(limit = 20, offset = 0) {
    return accountRepository.findAll(limit, offset);
  }

  async getAccountById(matk: number): Promise<SafeAccount | null> {
    const account = await accountRepository.findById(matk);
    return stripPassword(account);
  }

  /**
   * Tạo tài khoản kèm hồ sơ tương ứng (SV cần masv + hoten, GV cần magv + hoten) trong một transaction.
   */
  async createAccount(body: Record<string, unknown>): Promise<SafeAccount> {
    const username = parseUsername(body.username);
    const password = parsePassword(body.password);
    const role = parseRole(body.role);

    let profile: NewProfile | undefined;
    if (role === "SV") {
      const input = parseStudentInput({ ...body, matk: 1 }, "create");
      if (await studentRepository.isMasvTaken(input.masv!)) {
        throw new AppError("Mã số sinh viên đã tồn tại trên hệ thống", 409);
      }
      const { matk: _matk, ...rest } = input;
      profile = { kind: "SV", ...rest } as NewProfile;
    } else if (role === "GV") {
      const input = parseLecturerInput({ ...body, matk: 1 }, "create");
      if (await lecturerRepository.findByMagv(input.magv!)) {
        throw new AppError("Mã giảng viên đã tồn tại trên hệ thống", 409);
      }
      const { matk: _matk, ...rest } = input;
      profile = { kind: "GV", ...rest } as NewProfile;
    }

    if (await accountRepository.findByUsername(username)) {
      throw new AppError("Tên đăng nhập đã tồn tại", 409);
    }
    const created = await createAccountWithProfile({ username, password: await hashPassword(password), role }, profile);
    return stripPassword(created)!;
  }

  /** Đổi mật khẩu hoặc vai trò thì thu hồi mọi phiên đăng nhập cũ của tài khoản. */
  async updateAccount(matk: number, body: Record<string, unknown>): Promise<SafeAccount | null> {
    const updates: { username?: string; password?: string; role?: string } = {};
    if (body.username !== undefined) updates.username = parseUsername(body.username);
    if (body.role !== undefined) updates.role = parseRole(body.role);
    if (body.password !== undefined && body.password !== "") {
      updates.password = await hashPassword(parsePassword(body.password));
    }
    if (Object.keys(updates).length === 0) {
      throw new AppError("Không có trường hợp lệ để cập nhật (username, password, role)", 400);
    }

    const current = await accountRepository.findById(matk);
    if (!current) return null;
    if (updates.username && updates.username !== current.username && (await accountRepository.findByUsername(updates.username))) {
      throw new AppError("Tên đăng nhập đã tồn tại", 409);
    }

    const updated = await accountRepository.update(matk, updates);
    if (updated && (updates.password || (updates.role && updates.role !== current.role))) {
      await refreshTokenRepository.revokeAllForAccount(matk);
    }
    return stripPassword(updated);
  }

  async deleteAccount(matk: number, deletedBy?: number) {
    const deleted = await accountRepository.softDelete(matk, deletedBy);
    if (deleted) await refreshTokenRepository.revokeAllForAccount(matk);
    return deleted;
  }
}

export const accountService = new AccountService();

