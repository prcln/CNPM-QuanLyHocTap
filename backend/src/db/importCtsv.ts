// Nhập hoạt động hiện hành (hoặc N hoạt động mới nhất) từ CTSV vào CSDL. Chạy lại được: cập nhật theo mã, không tạo bản trùng.
//   npm run db:import:ctsv -- --env <đường dẫn .env chứa token CTSV> [--recent N] [--dry-run]
import fs from "fs";
import dotenv from "dotenv";
import { eq, sql } from "drizzle-orm";
import { client, db } from "./index.js";
import { hoatDong, hoatDongTieuChi } from "./schema.js";
import { fetchActivities, isCurrent, mostRecent, toActivityEvent, type CtsvCredentials } from "../services/ctsv.parser.js";
import type { ActivityEvent } from "../data/demoActivities.js";

/** Tên biến trùng với .env của ctsv-parser để dùng lại file đó; token không được chép vào dự án này. */
function credentials(envFile?: string): CtsvCredentials {
  const env = envFile ? dotenv.parse(fs.readFileSync(envFile)) : {};
  const username = env.USERNAME || process.env.CTSV_USERNAME;
  const authorization = env.AUTHORIZATION || process.env.CTSV_AUTHORIZATION;
  if (!username || !authorization) {
    throw new Error("Thiếu USERNAME / AUTHORIZATION của CTSV (truyền --env <file> hoặc đặt CTSV_USERNAME, CTSV_AUTHORIZATION)");
  }
  return {
    username,
    authorization,
    studentToken: env["X-STUDENT-PORTAL-TOKEN"] || process.env.CTSV_STUDENT_TOKEN,
    accessToken: env["X-ACCESS-TOKEN"] || process.env.CTSV_ACCESS_TOKEN,
  };
}

export async function upsertActivities(events: ActivityEvent[]) {
  await db.transaction(async (tx) => {
    for (const a of events) {
      const fields = {
        ten: a.title,
        donViToChuc: a.organizer,
        phanLoai: a.category,
        ngay: a.date,
        thoiGian: a.time,
        diaDiem: a.location,
        moTa: a.description,
        tags: a.tags,
      };
      // Không đụng tới số đăng ký, người phụ trách và trạng thái đã xóa: đó là dữ liệu của hệ thống này
      await tx.insert(hoatDong).values({ mahd: a.id, ...fields }).onConflictDoUpdate({ target: hoatDong.mahd, set: fields });
      await tx.delete(hoatDongTieuChi).where(eq(hoatDongTieuChi.mahd, a.id));
      if (a.criterionIds.length > 0) {
        await tx.insert(hoatDongTieuChi).values(a.criterionIds.map((maTieuChi) => ({ mahd: a.id, maTieuChi })));
      }
    }
  });
}

async function main() {
  const args = process.argv.slice(2);
  const envAt = args.indexOf("--env");
  const auth = credentials(envAt >= 0 ? args[envAt + 1] : undefined);
  const vnNow = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 19).replace("T", " ");

  const recentAt = args.indexOf("--recent");
  const recent = recentAt >= 0 ? Number(args[recentAt + 1]) : undefined;
  if (recent !== undefined && !(Number.isInteger(recent) && recent > 0)) {
    throw new Error("--recent cần một số nguyên dương");
  }
  const details = await fetchActivities(auth, (published) =>
    recent ? mostRecent(published, recent) : published.filter((a) => isCurrent(a, vnNow))
  );
  const events = details.map(toActivityEvent);
  for (const e of events) console.log(`- ${e.id} | ${e.date} | ${e.category} | [${e.criterionIds.join(",")}] ${e.title}`);

  if (args.includes("--dry-run")) {
    console.log(`Chạy thử: ${events.length} hoạt động, không ghi CSDL.`);
    return;
  }
  await upsertActivities(events);
  const [row] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(hoatDong)
    .where(sql`${hoatDong.mahd} LIKE 'ctsv-%'`);
  console.log(`✅ Đã nhập ${events.length} hoạt động. Tổng hoạt động CTSV trong CSDL: ${row.total}`);
}

main()
  .then(async () => {
    await client.end();
    process.exit(0);
  })
  .catch(async (error) => {
    console.error("❌ Import CTSV thất bại:", error.message || error);
    await client.end();
    process.exit(1);
  });
