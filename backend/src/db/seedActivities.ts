import { client, db } from "./index.js";
import { hoatDong, hoatDongTieuChi, sinhVien, thamGiaHoatDong } from "./schema.js";
import { DEMO_ACTIVITIES, DEMO_PARTICIPATION } from "../data/demoActivities.js";
import { inArray } from "drizzle-orm";

/** Nạp hoạt động mẫu. Chạy lại không ghi đè dữ liệu đã có. */
export async function seedActivities() {
  console.log("Seeding hoat_dong, hoat_dong_tieu_chi, tham_gia_hoat_dong...");

  await db
    .insert(hoatDong)
    .values(
      DEMO_ACTIVITIES.map((a) => ({
        mahd: a.id,
        ten: a.title,
        donViToChuc: a.organizer,
        phanLoai: a.category,
        ngay: a.date,
        thoiGian: a.time,
        diaDiem: a.location,
        soLuongToiDa: a.maxParticipants,
        soLuongDangKy: a.registeredCount,
        moTa: a.description,
        tags: a.tags,
      }))
    )
    .onConflictDoNothing();

  await db
    .insert(hoatDongTieuChi)
    .values(DEMO_ACTIVITIES.flatMap((a) => a.criterionIds.map((maTieuChi) => ({ mahd: a.id, maTieuChi }))))
    .onConflictDoNothing();

  // Chỉ gắn tham gia mẫu cho sinh viên thực sự tồn tại trong CSDL này
  const existing = await db
    .select({ masv: sinhVien.masv })
    .from(sinhVien)
    .where(inArray(sinhVien.masv, DEMO_PARTICIPATION.map((p) => p.masv)));
  const known = new Set(existing.map((s) => s.masv));
  const rows = DEMO_PARTICIPATION.filter((p) => known.has(p.masv)).map((p) => ({
    mahd: p.activityId,
    masv: p.masv,
    trangThai: p.status === "attended" ? "DaThamGia" : "DangKy",
    ngayXacNhan: p.status === "attended" ? new Date() : null,
  }));
  if (rows.length > 0) await db.insert(thamGiaHoatDong).values(rows).onConflictDoNothing();
}

// Chạy riêng qua CLI: chỉ nạp hoạt động, không tạo tài khoản mẫu
if (/[\\/]seedActivities\.(ts|js)$/.test(process.argv[1] ?? "")) {
  seedActivities()
    .then(async () => {
      console.log("✅ Activity seed completed");
      await client.end();
      process.exit(0);
    })
    .catch(async (error) => {
      console.error("❌ Activity seed failed:", error.message || error);
      await client.end();
      process.exit(1);
    });
}
