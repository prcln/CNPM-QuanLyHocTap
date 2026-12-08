import { comparePassword, hashPassword } from "../utils/password.utils.js";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  hashToken,
} from "../utils/jwt.utils.js";
import { jwtConfig } from "../config/jwt.config.js";
import {
  AuthClientMeta,
  AccountDto,
  JwtUserPayload,
} from "../types/auth.types.js";
import { accountRepository, AccountData } from "../repositories/account.repository.js";
import { refreshTokenRepository, RefreshTokenRecord } from "../repositories/refreshToken.repository.js";
import { studentRepository } from "../repositories/student.repository.js";
import { AppError } from "../utils/response.utils.js";

export interface RegisterInput {
  username: string;
  password: string;
  masv: number;
  hoten: string;
  email?: string;
}

function toAccountDto(user: AccountData): AccountDto {
  return {
    matk: user.matk,
    username: user.username,
    role: user.role,
    createdAt: user.createdAt || new Date(),
    updatedAt: user.updatedAt || new Date(),
  };
}

export class AuthService {
  /**
   * Đăng ký tài khoản mới (vai trò SV) kèm hồ sơ sinh viên
   */
  async register(input: RegisterInput, clientMeta: AuthClientMeta) {
    if (await accountRepository.findByUsername(input.username)) {
      throw new AppError("Tên đăng nhập đã tồn tại trên hệ thống", 409);
    }
    if (await studentRepository.isMasvTaken(input.masv)) {
      throw new AppError("Mã số sinh viên đã tồn tại trên hệ thống", 409);
    }

    const created = await accountRepository.create({
      username: input.username,
      password: await hashPassword(input.password),
      role: "SV",
    });

    try {
      await studentRepository.create({
        masv: input.masv,
        matk: created.matk,
        hoten: input.hoten,
        email: input.email,
      });
    } catch (error) {
      await accountRepository.softDelete(created.matk);
      throw error;
    }

    return this.issueSession(created, clientMeta);
  }

  /**
   * Đăng nhập với username và password
   */
  async login(username: string, pass: string, clientMeta: AuthClientMeta) {
    const user = await accountRepository.findByUsername(username);
    const isMatch = Boolean(user?.password) && (await comparePassword(pass, user!.password!));
    if (!user || !isMatch) {
      throw new AppError("Tài khoản hoặc mật khẩu không chính xác", 401);
    }
    return this.issueSession(user, clientMeta);
  }

  /**
   * Xoay vòng Refresh Token (Token Rotation)
   */
  async refreshToken(rawRefreshToken: string, clientMeta: AuthClientMeta) {
    if (!rawRefreshToken) {
      throw new AppError("Không tìm thấy Refresh Token", 401);
    }

    const decoded = verifyRefreshToken(rawRefreshToken);
    const tokenHash = hashToken(rawRefreshToken);
    const record = await refreshTokenRepository.findByHash(tokenHash);
    if (!record || record.matk !== decoded.matk) {
      throw new AppError("Refresh Token không hợp lệ", 401);
    }

    // revoke() chỉ trả true cho đúng một lời gọi, nên mỗi token chỉ đổi được một lần
    if (record.revokedAt || !(await refreshTokenRepository.revoke(tokenHash))) {
      await this.handleRefreshTokenReuse(record, clientMeta);
      throw new AppError("Refresh Token đã bị thu hồi", 403);
    }

    const user = await accountRepository.findById(decoded.matk);
    if (!user) {
      throw new AppError("Tài khoản người dùng không tồn tại hoặc đã bị khóa", 401);
    }
    return this.issueSession(user, clientMeta);
  }

  /**
   * Đổi mật khẩu: thu hồi mọi phiên cũ rồi cấp phiên mới cho thiết bị hiện tại
   */
  async changePassword(matk: number, currentPassword: string, newPassword: string, clientMeta: AuthClientMeta) {
    const user = await accountRepository.findById(matk);
    if (!user?.password || !(await comparePassword(currentPassword, user.password))) {
      // 400 thay vì 401 để client không coi là hết phiên
      throw new AppError("Mật khẩu hiện tại không chính xác", 400);
    }
    if (currentPassword === newPassword) {
      throw new AppError("Mật khẩu mới phải khác mật khẩu hiện tại", 400);
    }

    await accountRepository.update(matk, { password: await hashPassword(newPassword) });
    await refreshTokenRepository.revokeAllForAccount(matk);
    return this.issueSession(user, clientMeta);
  }

  async logout(rawRefreshToken?: string): Promise<void> {
    if (!rawRefreshToken) return;
    await refreshTokenRepository.revoke(hashToken(rawRefreshToken));
  }

  async getAccountById(matk: number): Promise<AccountDto | null> {
    const user = await accountRepository.findById(matk);
    return user ? toAccountDto(user) : null;
  }

  /**
   * Được gọi khi một refresh token đã thu hồi bị gửi lại.
   * Request này luôn bị từ chối (403) sau khi hàm chạy xong.
   */
  private async handleRefreshTokenReuse(record: RefreshTokenRecord, clientMeta: AuthClientMeta): Promise<void> {
    // TODO(human): quyết định phản ứng khi phát hiện token cũ bị dùng lại
  }

  private async issueSession(user: AccountData, clientMeta: AuthClientMeta) {
    const payload: JwtUserPayload = { matk: user.matk, username: user.username, role: user.role };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    await refreshTokenRepository.save({
      matk: user.matk,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + jwtConfig.refreshCookieMaxAge),
      userAgent: clientMeta.userAgent,
      ipAddress: clientMeta.ipAddress,
    });

    return { accessToken, refreshToken, account: toAccountDto(user) };
  }
}

export const authService = new AuthService();
