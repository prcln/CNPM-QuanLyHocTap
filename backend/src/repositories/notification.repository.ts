import { and, count, desc, eq } from "drizzle-orm";
import { client, db, isDbConnected } from "../db/index.js";
import { cauHinhNhacNho, thongBao } from "../db/schema.js";
import { DEFAULT_REMINDER_LEAD_HOURS, DEFAULT_TIMEZONE, resolveTimezone } from "../shared/deadline.js";
import { throwIfRejectedByDb } from "../utils/db-errors.js";

export type NotificationType = "deadline_upcoming" | "deadline_overdue" | "activity_upcoming";

export interface ReminderSettings {
  matk: number;
  remindersEnabled: boolean;
  leadHours: number[];
  remindOverdue: boolean;
  remindActivities: boolean;
  timezone: string;
  updatedAt?: string;
}

export interface NotificationItem {
  matb: number;
  matk: number;
  loai: NotificationType;
  tieuDe: string;
  noiDung: string;
  mabt: number | null;
  mahd: string | null;
  dedupeKey: string;
  daDoc: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface CreateNotificationInput {
  matk: number;
  loai: NotificationType;
  tieuDe: string;
  noiDung: string;
  mabt?: number | null;
  mahd?: string | null;
  dedupeKey: string;
}

const memorySettings = new Map<number, ReminderSettings>();
let memoryNotifications: NotificationItem[] = [];
let nextNotificationId = 1;

let schemaReady: boolean | null = null;

async function canUseDb(): Promise<boolean> {
  if (!(await isDbConnected())) return false;
  if (schemaReady !== null) return schemaReady;
  try {
    const [row] = await client`
      SELECT
        to_regclass('thong_bao') IS NOT NULL
        AND to_regclass('cau_hinh_nhac_nho') IS NOT NULL AS ready
    `;
    schemaReady = Boolean(row?.ready);
  } catch {
    schemaReady = false;
  }
  return schemaReady;
}

const defaultSettings = (matk: number): ReminderSettings => ({
  matk,
  remindersEnabled: true,
  leadHours: [...DEFAULT_REMINDER_LEAD_HOURS],
  remindOverdue: true,
  remindActivities: true,
  timezone: DEFAULT_TIMEZONE,
});

const toNotificationItem = (r: {
  matb: number;
  matk: number;
  loai: string;
  tieuDe: string;
  noiDung: string;
  mabt: number | null;
  mahd: string | null;
  dedupeKey: string;
  daDoc: boolean;
  readAt: Date | null;
  createdAt: Date;
}): NotificationItem => ({
  matb: r.matb,
  matk: r.matk,
  loai: r.loai as NotificationType,
  tieuDe: r.tieuDe,
  noiDung: r.noiDung,
  mabt: r.mabt,
  mahd: r.mahd,
  dedupeKey: r.dedupeKey,
  daDoc: r.daDoc,
  readAt: r.readAt ? r.readAt.toISOString() : null,
  createdAt: r.createdAt.toISOString(),
});

export class NotificationRepository {
  async getSettings(matk: number): Promise<ReminderSettings> {
    if (await canUseDb()) {
      const [row] = await db.select().from(cauHinhNhacNho).where(eq(cauHinhNhacNho.matk, matk));
      if (!row) return defaultSettings(matk);
      return {
        matk: row.matk,
        remindersEnabled: row.batNhacNho,
        leadHours: Array.isArray(row.mocNhacGio) ? [...row.mocNhacGio].sort((a, b) => b - a) : [...DEFAULT_REMINDER_LEAD_HOURS],
        remindOverdue: row.nhacQuaHan,
        remindActivities: row.nhacHoatDong,
        timezone: resolveTimezone(row.timezone),
        updatedAt: row.updatedAt.toISOString(),
      };
    }
    return memorySettings.get(matk) ?? defaultSettings(matk);
  }

  async upsertSettings(
    matk: number,
    patch: Partial<Omit<ReminderSettings, "matk" | "updatedAt">>,
  ): Promise<ReminderSettings> {
    const current = await this.getSettings(matk);
    const next: ReminderSettings = {
      matk,
      remindersEnabled: patch.remindersEnabled ?? current.remindersEnabled,
      leadHours: patch.leadHours ? [...patch.leadHours].sort((a, b) => b - a) : current.leadHours,
      remindOverdue: patch.remindOverdue ?? current.remindOverdue,
      remindActivities: patch.remindActivities ?? current.remindActivities,
      timezone: resolveTimezone(patch.timezone ?? current.timezone),
      updatedAt: new Date().toISOString(),
    };

    if (await canUseDb()) {
      const now = new Date();
      try {
        await db
          .insert(cauHinhNhacNho)
          .values({
            matk,
            batNhacNho: next.remindersEnabled,
            mocNhacGio: next.leadHours,
            nhacQuaHan: next.remindOverdue,
            nhacHoatDong: next.remindActivities,
            timezone: next.timezone,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: cauHinhNhacNho.matk,
            set: {
              batNhacNho: next.remindersEnabled,
              mocNhacGio: next.leadHours,
              nhacQuaHan: next.remindOverdue,
              nhacHoatDong: next.remindActivities,
              timezone: next.timezone,
              updatedAt: now,
            },
          });
        return this.getSettings(matk);
      } catch (err) {
        throwIfRejectedByDb(err);
        throw err;
      }
    }

    memorySettings.set(matk, next);
    return next;
  }

  async listNotifications(
    matk: number,
    options: { unreadOnly?: boolean; limit?: number } = {},
  ): Promise<{ items: NotificationItem[]; unreadCount: number }> {
    const limit = Math.min(100, Math.max(1, options.limit ?? 50));

    if (await canUseDb()) {
      const where = options.unreadOnly
        ? and(eq(thongBao.matk, matk), eq(thongBao.daDoc, false))
        : eq(thongBao.matk, matk);
      const rows = await db
        .select()
        .from(thongBao)
        .where(where)
        .orderBy(desc(thongBao.createdAt), desc(thongBao.matb))
        .limit(limit);
      const [unreadRec] = await db
        .select({ total: count() })
        .from(thongBao)
        .where(and(eq(thongBao.matk, matk), eq(thongBao.daDoc, false)));
      return {
        items: rows.map(toNotificationItem),
        unreadCount: Number(unreadRec?.total ?? 0),
      };
    }

    const mine = memoryNotifications
      .filter((n) => n.matk === matk)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.matb - a.matb);
    const unreadCount = mine.filter((n) => !n.daDoc).length;
    const filtered = options.unreadOnly ? mine.filter((n) => !n.daDoc) : mine;
    return { items: filtered.slice(0, limit), unreadCount };
  }

  /** Chống gửi trùng bằng khóa duy nhất `(matk, dedupeKey)`; trả null nếu đã tồn tại. */
  async createIfNotExists(input: CreateNotificationInput): Promise<NotificationItem | null> {
    const now = new Date();
    if (await canUseDb()) {
      try {
        const inserted = await db
          .insert(thongBao)
          .values({
            matk: input.matk,
            loai: input.loai,
            tieuDe: input.tieuDe,
            noiDung: input.noiDung,
            mabt: input.mabt ?? null,
            mahd: input.mahd ?? null,
            dedupeKey: input.dedupeKey,
            daDoc: false,
            createdAt: now,
          })
          .onConflictDoNothing({ target: [thongBao.matk, thongBao.dedupeKey] })
          .returning();
        return inserted[0] ? toNotificationItem(inserted[0]) : null;
      } catch (err) {
        throwIfRejectedByDb(err);
        throw err;
      }
    }

    if (memoryNotifications.some((n) => n.matk === input.matk && n.dedupeKey === input.dedupeKey)) {
      return null;
    }
    const created: NotificationItem = {
      matb: nextNotificationId++,
      matk: input.matk,
      loai: input.loai,
      tieuDe: input.tieuDe,
      noiDung: input.noiDung,
      mabt: input.mabt ?? null,
      mahd: input.mahd ?? null,
      dedupeKey: input.dedupeKey,
      daDoc: false,
      readAt: null,
      createdAt: now.toISOString(),
    };
    memoryNotifications.push(created);
    return created;
  }

  async markRead(matk: number, matb: number): Promise<NotificationItem | null> {
    const now = new Date();
    if (await canUseDb()) {
      const rows = await db
        .update(thongBao)
        .set({ daDoc: true, readAt: now })
        .where(and(eq(thongBao.matb, matb), eq(thongBao.matk, matk)))
        .returning();
      return rows[0] ? toNotificationItem(rows[0]) : null;
    }

    const found = memoryNotifications.find((n) => n.matb === matb && n.matk === matk);
    if (!found) return null;
    found.daDoc = true;
    found.readAt = now.toISOString();
    return found;
  }

  async markAllRead(matk: number): Promise<number> {
    const now = new Date();
    if (await canUseDb()) {
      const rows = await db
        .update(thongBao)
        .set({ daDoc: true, readAt: now })
        .where(and(eq(thongBao.matk, matk), eq(thongBao.daDoc, false)))
        .returning({ matb: thongBao.matb });
      return rows.length;
    }

    let updated = 0;
    const nowIso = now.toISOString();
    for (const n of memoryNotifications) {
      if (n.matk === matk && !n.daDoc) {
        n.daDoc = true;
        n.readAt = nowIso;
        updated++;
      }
    }
    return updated;
  }
}

export const notificationRepository = new NotificationRepository();
