import { and, eq, isNull, sql } from "drizzle-orm";
import { client, db, isDbConnected } from "../db/index.js";
import { hoatDong, hoatDongTieuChi, thamGiaHoatDong } from "../db/schema.js";
import { AppError } from "../utils/response.utils.js";
import {
  DEMO_ACTIVITIES,
  DEMO_PARTICIPATION,
  type ActivityCategory,
  type ActivityEvent,
  type Participation,
} from "../data/demoActivities.js";

export type ToggleOutcome = "registered" | "cancelled" | "full" | "attended";

interface ActivityStore {
  listEvents(): Promise<ActivityEvent[]>;
  listParticipation(masv: number): Promise<Map<string, Participation>>;
  toggleRegistration(masv: number, activityId: string): Promise<ToggleOutcome>;
  confirmAttendance(masv: number, activityId: string, confirmedBy: number): Promise<boolean>;
  createEvent(data: any, creatorMatk: number): Promise<ActivityEvent>;
  updateEvent(id: string, data: any, requesterMatk: number, isAdmin: boolean): Promise<ActivityEvent>;
  deleteEvent(id: string, requesterMatk: number, isAdmin: boolean): Promise<boolean>;
  getOrganizer(id: string): Promise<number | null>;
  getRegisteredStudents(id: string): Promise<number[]>;
}

const dbStore: ActivityStore = {
  async listEvents() {
    const rows = await db
      .select({ event: hoatDong, maTieuChi: hoatDongTieuChi.maTieuChi })
      .from(hoatDong)
      .leftJoin(hoatDongTieuChi, eq(hoatDong.mahd, hoatDongTieuChi.mahd))
      .where(isNull(hoatDong.deletedAt))
      .orderBy(hoatDong.mahd, hoatDongTieuChi.maTieuChi);

    const events = new Map<string, ActivityEvent>();
    for (const { event: row, maTieuChi } of rows) {
      let event = events.get(row.mahd);
      if (!event) {
        event = {
          id: row.mahd,
          title: row.ten,
          organizer: row.donViToChuc,
          category: row.phanLoai as ActivityCategory,
          criterionIds: [],
          date: row.ngay,
          time: row.thoiGian,
          location: row.diaDiem,
          maxParticipants: row.soLuongToiDa ?? undefined,
          registeredCount: row.soLuongDangKy,
          description: row.moTa,
          imageUrl: row.hinhAnh ?? undefined,
          tags: row.tags ?? undefined,
        };
        events.set(row.mahd, event);
      }
      if (maTieuChi !== null) event.criterionIds.push(maTieuChi);
    }
    return [...events.values()];
  },

  async listParticipation(masv) {
    const rows = await db.select().from(thamGiaHoatDong).where(eq(thamGiaHoatDong.masv, masv));
    return new Map(rows.map((r) => [r.mahd, r.trangThai === "DaThamGia" ? "attended" : "registered"]));
  },

  // Không throw trong transaction: proxy `db` coi mọi lỗi là mất kết nối và mở circuit breaker
  async toggleRegistration(masv, activityId) {
    const record = and(eq(thamGiaHoatDong.mahd, activityId), eq(thamGiaHoatDong.masv, masv));

    return db.transaction(async (tx): Promise<ToggleOutcome> => {
      const inserted = await tx
        .insert(thamGiaHoatDong)
        .values({ mahd: activityId, masv })
        .onConflictDoNothing()
        .returning();

      if (inserted.length > 0) {
        // Kiểm tra còn chỗ và tăng số lượng trong cùng một câu UPDATE
        const seat = await tx
          .update(hoatDong)
          .set({ soLuongDangKy: sql`${hoatDong.soLuongDangKy} + 1` })
          .where(
            and(
              eq(hoatDong.mahd, activityId),
              sql`(${hoatDong.soLuongToiDa} IS NULL OR ${hoatDong.soLuongDangKy} < ${hoatDong.soLuongToiDa})`
            )
          )
          .returning();
        if (seat.length > 0) return "registered";
        await tx.delete(thamGiaHoatDong).where(record);
        return "full";
      }

      const removed = await tx
        .delete(thamGiaHoatDong)
        .where(and(record, eq(thamGiaHoatDong.trangThai, "DangKy")))
        .returning();
      if (removed.length === 0) return "attended";

      await tx
        .update(hoatDong)
        .set({ soLuongDangKy: sql`GREATEST(${hoatDong.soLuongDangKy} - 1, 0)` })
        .where(eq(hoatDong.mahd, activityId));
      return "cancelled";
    });
  },

  async confirmAttendance(masv, activityId, confirmedBy) {
    const rows = await db
      .update(thamGiaHoatDong)
      .set({
        trangThai: "DaThamGia",
        ngayXacNhan: sql`COALESCE(${thamGiaHoatDong.ngayXacNhan}, NOW())`,
        nguoiXacNhan: sql`COALESCE(${thamGiaHoatDong.nguoiXacNhan}, ${confirmedBy})`,
      })
      .where(and(eq(thamGiaHoatDong.mahd, activityId), eq(thamGiaHoatDong.masv, masv)))
      .returning();
    return rows.length > 0;
  },

  async createEvent(data, creatorMatk) {
    const mahd = data.id || `act-${Date.now()}`;
    await db.insert(hoatDong).values({
      mahd,
      ten: data.title,
      donViToChuc: data.organizer || "Khoa/Ban",
      phanLoai: data.category || "academic",
      ngay: data.date,
      thoiGian: data.time || "08:00",
      diaDiem: data.location || "Đang cập nhật",
      soLuongToiDa: data.maxParticipants || null,
      soLuongDangKy: 0,
      moTa: data.description || "",
      hinhAnh: data.imageUrl || null,
      tags: data.tags || [],
      nguoiPhuTrach: creatorMatk,
    });
    if (data.criterionIds && Array.isArray(data.criterionIds)) {
      for (const maTieuChi of data.criterionIds) {
        await db.insert(hoatDongTieuChi).values({ mahd, maTieuChi }).onConflictDoNothing();
      }
    }
    const events = await this.listEvents();
    return events.find((e) => e.id === mahd)!;
  },

  async updateEvent(id, data, requesterMatk, isAdmin) {
    const [existing] = await db.select().from(hoatDong).where(eq(hoatDong.mahd, id));
    if (!existing) throw new AppError("Không tìm thấy hoạt động", 404);
    if (!isAdmin && existing.nguoiPhuTrach && existing.nguoiPhuTrach !== requesterMatk) {
      throw new AppError("Bạn không có quyền chỉnh sửa hoạt động này", 403);
    }

    await db.update(hoatDong).set({
      ten: data.title ?? existing.ten,
      donViToChuc: data.organizer ?? existing.donViToChuc,
      phanLoai: data.category ?? existing.phanLoai,
      ngay: data.date ?? existing.ngay,
      thoiGian: data.time ?? existing.thoiGian,
      diaDiem: data.location ?? existing.diaDiem,
      soLuongToiDa: data.maxParticipants !== undefined ? data.maxParticipants : existing.soLuongToiDa,
      moTa: data.description ?? existing.moTa,
      hinhAnh: data.imageUrl ?? existing.hinhAnh,
      tags: data.tags ?? existing.tags,
    }).where(eq(hoatDong.mahd, id));

    if (data.criterionIds) {
      await db.delete(hoatDongTieuChi).where(eq(hoatDongTieuChi.mahd, id));
      for (const maTieuChi of data.criterionIds) {
        await db.insert(hoatDongTieuChi).values({ mahd: id, maTieuChi }).onConflictDoNothing();
      }
    }
    const events = await this.listEvents();
    return events.find((e) => e.id === id)!;
  },

  async deleteEvent(id, requesterMatk, isAdmin) {
    const [existing] = await db.select().from(hoatDong).where(eq(hoatDong.mahd, id));
    if (!existing) return false;
    if (!isAdmin && existing.nguoiPhuTrach && existing.nguoiPhuTrach !== requesterMatk) {
      throw new AppError("Bạn không có quyền xóa hoạt động này", 403);
    }
    await db.update(hoatDong).set({ deletedAt: new Date() }).where(eq(hoatDong.mahd, id));
    return true;
  },

  async getOrganizer(id) {
    const [row] = await db.select({ nguoiPhuTrach: hoatDong.nguoiPhuTrach }).from(hoatDong).where(eq(hoatDong.mahd, id));
    return row?.nguoiPhuTrach ?? null;
  },

  async getRegisteredStudents(id) {
    const rows = await db.select({ masv: thamGiaHoatDong.masv }).from(thamGiaHoatDong).where(eq(thamGiaHoatDong.mahd, id));
    return rows.map((r) => r.masv);
  },
};

// Bộ nhớ dự phòng khi không có CSDL
const memoryEvents: ActivityEvent[] = DEMO_ACTIVITIES.map((a) => ({ ...a }));
const memoryParticipation = new Map<string, Participation>(
  DEMO_PARTICIPATION.map((p) => [`${p.activityId}:${p.masv}`, p.status])
);

const memoryStore: ActivityStore = {
  async listEvents() {
    return memoryEvents.map((a) => ({ ...a }));
  },

  async listParticipation(masv) {
    const result = new Map<string, Participation>();
    for (const event of memoryEvents) {
      const status = memoryParticipation.get(`${event.id}:${masv}`);
      if (status) result.set(event.id, status);
    }
    return result;
  },

  async toggleRegistration(masv, activityId) {
    const event = memoryEvents.find((a) => a.id === activityId)!;
    const key = `${activityId}:${masv}`;
    const status = memoryParticipation.get(key);
    if (status === "attended") return "attended";
    if (status === "registered") {
      memoryParticipation.delete(key);
      event.registeredCount = Math.max(0, event.registeredCount - 1);
      return "cancelled";
    }
    if (event.maxParticipants && event.registeredCount >= event.maxParticipants) return "full";
    memoryParticipation.set(key, "registered");
    event.registeredCount += 1;
    return "registered";
  },

  async confirmAttendance(masv, activityId) {
    const key = `${activityId}:${masv}`;
    if (!memoryParticipation.has(key)) return false;
    memoryParticipation.set(key, "attended");
    return true;
  },

  async createEvent(data, creatorMatk) {
    const newEvent: any = {
      id: data.id || `act-${Date.now()}`,
      title: data.title,
      organizer: data.organizer || "Khoa/Ban",
      category: data.category || "academic",
      criterionIds: data.criterionIds || [121],
      date: data.date,
      time: data.time || "08:00",
      location: data.location || "Đang cập nhật",
      maxParticipants: data.maxParticipants || undefined,
      registeredCount: 0,
      description: data.description || "",
      imageUrl: data.imageUrl || undefined,
      tags: data.tags || undefined,
      nguoiPhuTrach: creatorMatk,
    };
    memoryEvents.push(newEvent);
    return newEvent;
  },

  async updateEvent(id, data, requesterMatk, isAdmin) {
    const event = memoryEvents.find((e) => e.id === id);
    if (!event) throw new AppError("Không tìm thấy hoạt động", 404);
    if (!isAdmin && (event as any).nguoiPhuTrach && (event as any).nguoiPhuTrach !== requesterMatk) {
      throw new AppError("Bạn không có quyền chỉnh sửa hoạt động này", 403);
    }
    Object.assign(event, {
      title: data.title ?? event.title,
      organizer: data.organizer ?? event.organizer,
      category: data.category ?? event.category,
      criterionIds: data.criterionIds ?? event.criterionIds,
      date: data.date ?? event.date,
      time: data.time ?? event.time,
      location: data.location ?? event.location,
      maxParticipants: data.maxParticipants !== undefined ? data.maxParticipants : event.maxParticipants,
      description: data.description ?? event.description,
      tags: data.tags ?? event.tags,
    });
    return event;
  },

  async deleteEvent(id, requesterMatk, isAdmin) {
    const idx = memoryEvents.findIndex((e) => e.id === id);
    if (idx === -1) return false;
    const event = memoryEvents[idx];
    if (!isAdmin && (event as any).nguoiPhuTrach && (event as any).nguoiPhuTrach !== requesterMatk) {
      throw new AppError("Bạn không có quyền xóa hoạt động này", 403);
    }
    memoryEvents.splice(idx, 1);
    return true;
  },

  async getOrganizer(id) {
    const event = memoryEvents.find((e) => e.id === id);
    return (event as any)?.nguoiPhuTrach ?? null;
  },

  async getRegisteredStudents(id) {
    const res: number[] = [];
    for (const [key] of memoryParticipation.entries()) {
      const [actId, masvStr] = key.split(":");
      if (actId === id) {
        res.push(Number(masvStr));
      }
    }
    return res;
  },
};

let tablesFound = false;
let warned = false;

/**
 * Chọn nơi lưu cho mỗi lời gọi. Dùng `client` để dò bảng: truy vấn bảng chưa tồn tại qua `db`
 * sẽ mở circuit breaker của cả ứng dụng.
 */
async function store(): Promise<ActivityStore> {
  if (!(await isDbConnected())) return memoryStore;
  if (!tablesFound) {
    const [row] = await client`SELECT to_regclass('tham_gia_hoat_dong') IS NOT NULL AS found`;
    tablesFound = Boolean(row?.found);
    if (!tablesFound) {
      if (!warned) console.warn("⚠️ Chưa có bảng hoạt động (chạy `npm run db:migrate`). Đang dùng bộ nhớ tạm.");
      warned = true;
      return memoryStore;
    }
  }
  return dbStore;
}

export const activityRepository: ActivityStore = {
  listEvents: async () => (await store()).listEvents(),
  listParticipation: async (masv) => (await store()).listParticipation(masv),
  toggleRegistration: async (masv, id) => (await store()).toggleRegistration(masv, id),
  confirmAttendance: async (masv, id, by) => (await store()).confirmAttendance(masv, id, by),
  createEvent: async (data, creatorMatk) => (await store()).createEvent(data, creatorMatk),
  updateEvent: async (id, data, requesterMatk, isAdmin) => (await store()).updateEvent(id, data, requesterMatk, isAdmin),
  deleteEvent: async (id, requesterMatk, isAdmin) => (await store()).deleteEvent(id, requesterMatk, isAdmin),
  getOrganizer: async (id) => (await store()).getOrganizer(id),
  getRegisteredStudents: async (id) => (await store()).getRegisteredStudents(id),
};
