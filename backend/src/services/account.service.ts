import { accountRepository, stripPassword, SafeAccount } from "../repositories/account.repository.js";
import { studentRepository } from "../repositories/student.repository.js";
import { lecturerRepository } from "../repositories/lecturer.repository.js";
import { refreshTokenRepository } from "../repositories/refreshToken.repository.js";
import { hashPassword } from "../utils/password.utils.js";
import { db } from "../db/index.js";
import { throwIfRejectedByDb } from "../utils/db-errors.js";

const ALLOWED_ROLES = ["SV", "GV", "AD"];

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

  async createAccount(data: {
    username: string;
    password: string;
    role?: string;
    masv?: number;
    magv?: number;
    hoten?: string;
    email?: string;
    chuong_trinh?: string;
    lop?: string;
  }): Promise<SafeAccount> {
    const role = data.role || "SV";

    if (!ALLOWED_ROLES.includes(role)) {
      const err: any = new Error("Vai trò không hợp lệ. Chỉ chấp nhận SV, GV, AD");
      err.statusCode = 400;
      throw err;
    }

    const existing = await accountRepository.findByUsername(data.username);
    if (existing) {
      const err: any = new Error("Tên đăng nhập đã tồn tại");
      err.statusCode = 409;
      throw err;
    }

    const hashed = await hashPassword(data.password);

    let created: any;

    try {
      await db.transaction(async (tx) => {
        created = await accountRepository.create({
          username: data.username,
          password: hashed,
          role,
        });

        if (role === "SV") {
          const masv = data.masv || Math.floor(20210000 + Math.random() * 90000);
          const hoten = data.hoten || data.username;

          if (await studentRepository.isMasvTaken(masv)) {
            const err: any = new Error("Mã sinh viên đã tồn tại");
            err.statusCode = 409;
            throw err;
          }

          await studentRepository.create({
            masv,
            matk: created.matk,
            hoten,
            email: data.email || null,
            chuong_trinh: data.chuong_trinh || "CNPM",
            lop: data.lop || "K66 - CNPM 01",
            khoa: 66,
            trangThai: "Học",
          });
        } else if (role === "GV") {
          const magv = data.magv || Math.floor(100 + Math.random() * 900);
          const hoten = data.hoten || data.username;
          await lecturerRepository.create({
            magv,
            matk: created.matk,
            hoten,
            email: data.email || null,
          });
        }
      });
    } catch (err: any) {
      if (err.statusCode) throw err;
      throwIfRejectedByDb(err);
      // Fallback if db offline or fails inside transaction
      if (!created) {
        created = await accountRepository.create({
          username: data.username,
          password: hashed,
          role,
        });
      }
      if (role === "SV") {
        const masv = data.masv || Math.floor(20210000 + Math.random() * 90000);
        await studentRepository.create({
          masv,
          matk: created.matk,
          hoten: data.hoten || data.username,
          email: data.email || null,
          chuong_trinh: data.chuong_trinh || "CNPM",
          lop: data.lop || "K66 - CNPM 01",
          khoa: 66,
          trangThai: "Học",
        });
      } else if (role === "GV") {
        const magv = data.magv || Math.floor(100 + Math.random() * 900);
        await lecturerRepository.create({
          magv,
          matk: created.matk,
          hoten: data.hoten || data.username,
          email: data.email || null,
        });
      }
    }

    return stripPassword(created)!;
  }

  async updateAccount(matk: number, data: { username?: string; password?: string; role?: string }): Promise<SafeAccount | null> {
    const existing = await accountRepository.findById(matk);
    if (!existing) return null;

    if (data.role !== undefined && !ALLOWED_ROLES.includes(data.role)) {
      const err: any = new Error("Vai trò không hợp lệ. Chỉ chấp nhận SV, GV, AD");
      err.statusCode = 400;
      throw err;
    }

    const updates: any = {};
    if (data.username !== undefined) updates.username = data.username;
    if (data.role !== undefined) updates.role = data.role;

    let passwordChanged = false;
    let roleChanged = false;

    if (data.password) {
      updates.password = await hashPassword(data.password);
      passwordChanged = true;
    }
    if (data.role !== undefined && data.role !== existing.role) {
      roleChanged = true;
    }

    const updated = await accountRepository.update(matk, updates);

    if (passwordChanged || roleChanged) {
      await refreshTokenRepository.revokeAllForAccount(matk);
    }

    return stripPassword(updated);
  }

  async deleteAccount(matk: number, deletedBy?: number) {
    const deleted = await accountRepository.softDelete(matk, deletedBy);
    if (deleted) {
      await refreshTokenRepository.revokeAllForAccount(matk);
    }
    return deleted;
  }
}

export const accountService = new AccountService();


