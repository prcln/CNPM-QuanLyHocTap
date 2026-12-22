import { and, eq, isNull, sql } from "drizzle-orm";
import { client, db, isDbConnected } from "../db/index.js";
import { hoatDong, hoatDongTieuChi, thamGiaHoatDong } from "../db/schema.js";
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
  /** activityId -> trạng thái của một sinh viên */
  listParticipation(masv: number): Promise<Map<string, Participation>>;
  toggleRegistration(masv: number, activityId: string): Promise<ToggleOutcome>;
  /** false nếu sinh viên chưa đăng ký */
  confirmAttendance(masv: number, activityId: string, confirmedBy: number): Promise<boolean>;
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
        // Xác nhận lại lần nữa không đổi người/thời điểm xác nhận đầu tiên
        ngayXacNhan: sql`COALESCE(${thamGiaHoatDong.ngayXacNhan}, NOW())`,
        nguoiXacNhan: sql`COALESCE(${thamGiaHoatDong.nguoiXacNhan}, ${confirmedBy})`,
      })
      .where(and(eq(thamGiaHoatDong.mahd, activityId), eq(thamGiaHoatDong.masv, masv)))
      .returning();
    return rows.length > 0;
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
};
