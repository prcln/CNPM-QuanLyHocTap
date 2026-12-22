import { eq, and, isNull } from "drizzle-orm";
import { db } from "../db/index.js";
import { throwIfRejectedByDb } from "../utils/db-errors.js";
import { refreshTokens } from "../db/schema.js";

export interface NewRefreshToken {
  matk: number;
  tokenHash: string;
  expiresAt: Date;
  userAgent?: string;
  ipAddress?: string;
}

export interface RefreshTokenRecord extends NewRefreshToken {
  revokedAt?: Date | null;
}

// In-memory fallback
const memoryTokens = new Map<string, RefreshTokenRecord>();
// Ghi nhớ cả token thu hồi lúc DB offline, để DB online lại không "hồi sinh" chúng
const revokedLocally = new Map<string, Date>();

export class RefreshTokenRepository {
  async save(data: NewRefreshToken): Promise<void> {
    try {
      await db.insert(refreshTokens).values(data);
      return;
    } catch (err) {
      throwIfRejectedByDb(err);
    }
    memoryTokens.set(data.tokenHash, { ...data });
  }

  async findByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    let record: RefreshTokenRecord | undefined;
    try {
      const [res] = await db.select().from(refreshTokens).where(eq(refreshTokens.tokenHash, tokenHash));
      if (res) record = res as RefreshTokenRecord;
    } catch {
      // Fallback
    }
    record ??= memoryTokens.get(tokenHash);
    if (!record) return null;
    return { ...record, revokedAt: record.revokedAt ?? revokedLocally.get(tokenHash) ?? null };
  }

  /** Trả true nếu chính lời gọi này thu hồi token. */
  async revoke(tokenHash: string): Promise<boolean> {
    if (revokedLocally.has(tokenHash)) return false;
    try {
      const rows = await db
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(and(eq(refreshTokens.tokenHash, tokenHash), isNull(refreshTokens.revokedAt)))
        .returning();
      if (rows.length > 0) {
        revokedLocally.set(tokenHash, new Date());
        return true;
      }
    } catch (err) {
      throwIfRejectedByDb(err);
    }
    if (revokedLocally.has(tokenHash)) return false;
    const inMemory = memoryTokens.has(tokenHash);
    revokedLocally.set(tokenHash, new Date());
    return inMemory;
  }

  async revokeAllForAccount(matk: number): Promise<void> {
    try {
      await db
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(and(eq(refreshTokens.matk, matk), isNull(refreshTokens.revokedAt)));
    } catch (err) {
      throwIfRejectedByDb(err);
    }
    for (const [hash, record] of memoryTokens) {
      if (record.matk === matk && !revokedLocally.has(hash)) revokedLocally.set(hash, new Date());
    }
  }
}

export const refreshTokenRepository = new RefreshTokenRepository();
