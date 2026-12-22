// FR-08, FR-09, một phần FR-10: quyền truy cập bài tập/nhóm, tiến độ cá nhân, quá hạn theo timezone & chống trùng nhắc việc.
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || "postgresql://x:x@127.0.0.1:1/none";
process.env.DIRECT_URL = process.env.DATABASE_URL;
process.env.ALLOW_MEMORY_FALLBACK = "true";

import type { Server } from "http";
import {
  evaluateDeadlineState,
  formatDeadlineInTimezone,
  parseDeadlineInput,
  toDatetimeLocalInTimezone,
} from "./shared/deadline.js";

const PORT = 3094;
const base = `http://localhost:${PORT}/api/v1`;

let passed = 0;
let failed = 0;
function check(condition: boolean, name: string, info?: unknown) {
  if (condition) {
    passed++;
    console.log(`  ✅ ${name}`);
  } else {
    failed++;
    console.error(`  ❌ ${name}`, info ?? "");
  }
}

async function run() {
  const { default: app } = require("./app.js");
  const { generateAccessToken } = require("./utils/jwt.utils.js");
  const { runReminderSweep } = require("./services/reminder.scheduler.js");
  const { DEMO_ACTIVITIES } = require("./data/demoActivities.js");
  await require("./db/index.js").isDbConnected();

  const tokenOf = (matk: number, username: string, role: string) =>
    generateAccessToken({ matk, username, role });
  const AD = tokenOf(1, "admin", "AD");
  const GV = tokenOf(2, "gv_huong", "GV");
  const SV1 = tokenOf(3, "sv_20210001", "SV"); // học lớp 1, 2, 3
  const SV2 = tokenOf(4, "sv_20210002", "SV"); // học lớp 1, 4

  async function call(method: string, path: string, token?: string, body?: unknown) {
    const res = await fetch(base + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json: any = await res.json();
    return { status: res.status, data: json.data, message: json.message };
  }

  console.log("\n--- 1. Quy ước Timezone & Đánh giá quá hạn ---");
  const vnParsed = parseDeadlineInput("2026-12-20T10:30", "Asia/Ho_Chi_Minh");
  check(vnParsed?.toISOString() === "2026-12-20T03:30:00.000Z", "Chuyển 10:30 GMT+7 sang 03:30 UTC", vnParsed);
  check(
    formatDeadlineInTimezone("2026-12-20T03:30:00.000Z", "Asia/Tokyo") === "20/12/2026 12:30",
    "Cùng mốc UTC hiển thị đúng 12:30 ở Asia/Tokyo (GMT+9)",
  );
  check(
    toDatetimeLocalInTimezone("2026-12-20T03:30:00.000Z", "UTC") === "2026-12-20T03:30",
    "Chuyển ngược về datetime-local chuẩn ở UTC",
  );
  const overdueEval = evaluateDeadlineState("2026-12-01T00:00:00.000Z", "in_progress", Date.parse("2026-12-02T00:00:00.000Z"));
  check(overdueEval.isOverdue && !overdueEval.isCompleted, "Bài in_progress quá hạn có isOverdue = true");
  const doneEval = evaluateDeadlineState("2026-12-01T00:00:00.000Z", "completed", Date.parse("2026-12-02T00:00:00.000Z"));
  check(!doneEval.isOverdue && doneEval.isCompleted, "Bài đã completed không còn bị tính là quá hạn");

  const server: Server = await new Promise((resolve) => {
    const s = app.listen(PORT, () => resolve(s));
  });

  try {
    console.log("\n--- 2. Phân quyền SV-only & Gắn lớp malh bắt buộc ---");
    check((await call("GET", "/assignments")).status === 401, "Chưa đăng nhập bị chặn 401");
    check((await call("GET", "/assignments", GV)).status === 403, "GV không truy cập API bài tập của SV");
    check((await call("POST", "/assignments", AD, { malh: 1, title: "X" })).status === 403, "AD không tạo bài tập ở module SV");
    check((await call("POST", "/assignments", SV1, { title: "Thiếu malh" })).status === 400, "Thiếu malh trả 400, không rơi về lớp 1");
    check((await call("POST", "/assignments", SV1, { malh: 4, title: "Lớp ngoài" })).status === 403, "SV1 không tạo được bài ở lớp 4 không học");
    check((await call("GET", "/classes/4/assignments", SV1)).status === 403, "SV1 không xem được bài tập của lớp 4");

    const created = await call("POST", "/assignments", SV1, {
      malh: 1,
      title: "Đặc tả kiến trúc Microservices",
      description: "Nộp bản vẽ C4 model",
      deadline: "2026-12-25T18:00",
      timezone: "Asia/Tokyo",
      priority: "high",
      status: "in_progress",
      estimatedHours: 5.5,
    });
    check(
      created.status === 201 &&
        created.data.malh === 1 &&
        created.data.deadline === "2026-12-25T09:00:00.000Z" &&
        created.data.status === "in_progress" &&
        created.data.priority === "high" &&
        created.data.estimatedHours === 5.5 &&
        created.data.canEdit === true,
      "Tạo bài tập theo timezone Asia/Tokyo lưu đúng UTC + trạng thái in_progress",
      created.data,
    );
    const mabt = created.data.mabt;

    console.log("\n--- 3. Trạng thái cá nhân độc lập & Chặn sửa/xóa bài của người khác ---");
    const sv2View = await call("GET", `/assignments/${mabt}`, SV2);
    check(
      sv2View.status === 200 && sv2View.data.status === "pending" && sv2View.data.canEdit === false,
      "SV2 cùng lớp 1 thấy bài tập với trạng thái riêng (pending) và canEdit = false",
      sv2View.data,
    );
    check(
      (await call("PUT", `/assignments/${mabt}`, SV2, { title: "Sửa trộm" })).status === 403,
      "SV2 không sửa được nội dung bài tập do SV1 tạo",
    );
    check(
      (await call("DELETE", `/assignments/${mabt}`, SV2)).status === 403,
      "SV2 không xóa được bài tập do SV1 tạo",
    );
    const sv2Done = await call("PATCH", `/assignments/${mabt}/status`, SV2, {
      status: "completed",
      priority: "low",
      estimatedHours: 2,
    });
    check(sv2Done.status === 200 && sv2Done.data.status === "completed", "SV2 đánh dấu completed cho riêng mình");
    const sv1StillInProgress = await call("GET", `/assignments/${mabt}`, SV1);
    check(
      sv1StillInProgress.data.status === "in_progress" && sv1StillInProgress.data.priority === "high",
      "Trạng thái in_progress của SV1 hoàn toàn không bị ảnh hưởng bởi SV2",
    );

    console.log("\n--- 4. Xử lý bài tập quá hạn (Overdue) ---");
    const pastIso = new Date(Date.now() - 6 * 3600000).toISOString();
    const overdueTask = await call("POST", "/classes/2/assignments", SV1, {
      title: "Lab Wireshark quá hạn",
      deadline: pastIso,
      status: "in_progress",
    });
    check(
      overdueTask.status === 201 && overdueTask.data.isOverdue === true && overdueTask.data.status === "in_progress",
      "Bài quá hạn chưa xong có isOverdue = true và giữ nguyên status = in_progress",
      overdueTask.data,
    );
    const overdueList = await call("GET", "/assignments?overdue=true", SV1);
    check(
      overdueList.data.some((a: any) => a.mabt === overdueTask.data.mabt),
      "Bộ lọc ?overdue=true trả về đúng bài quá hạn",
    );

    console.log("\n--- 5. Quy tắc phân quyền & tham gia nhóm (nhom / nhom_sv) ---");
    // Bài tập 4 thuộc lớp 3: SV2 không học lớp 3
    check((await call("GET", "/assignments/4/groups", SV2)).status === 403, "SV ngoài lớp không xem được nhóm");
    check(
      (await call("POST", "/assignments/4/groups", SV2, { deTai: "Nhóm ngoài lớp" })).status === 403,
      "SV ngoài lớp không tạo được nhóm",
    );

    const groupCreated = await call("POST", `/assignments/${mabt}/groups`, SV1, {
      deTai: "Đề tài Hệ phân tán",
      masv: 20210002, // cố tình gửi masv khác để kiểm tra server phải phớt lờ và dùng token SV1
    });
    check(
      groupCreated.status === 201 &&
        groupCreated.data.members.length === 1 &&
        groupCreated.data.members[0].masv === 20210001,
      "Tạo nhóm tự thêm đúng SV1 từ token, bỏ qua masv giả mạo",
      groupCreated.data,
    );
    const manhom = groupCreated.data.manhom;

    check(
      (await call("POST", `/assignments/${mabt}/groups`, SV1, { deTai: "Nhóm thứ 2" })).status === 409,
      "Chặn tạo nhóm thứ 2 trên cùng một bài tập (409)",
    );
    check(
      (await call("POST", `/groups/${manhom}/members/20210002`, SV1)).status === 403,
      "Chặn SV1 tự ý thêm SV2 vào nhóm (403)",
    );
    check(
      (await call("PUT", `/groups/${manhom}`, SV2, { deTai: "Sửa khi chưa vào nhóm" })).status === 403,
      "Chặn SV chưa trong nhóm sửa đề tài (403)",
    );

    const sv2Joined = await call("POST", `/groups/${manhom}/members/20210002`, SV2);
    check(sv2Joined.status === 200 && sv2Joined.data.members.length === 2, "SV2 tự tham gia nhóm thành công");
    check(
      (await call("POST", `/groups/${manhom}/members/20210002`, SV2)).status === 409,
      "Chặn tham gia trùng lần 2 (409)",
    );
    check(
      (await call("DELETE", `/groups/${manhom}/members/20210001`, SV2)).status === 403,
      "Chặn SV2 xóa SV1 khỏi nhóm (403)",
    );
    check(
      (await call("PUT", `/groups/${manhom}`, SV2, { deTai: "Đề tài Hệ phân tán v2" })).status === 200,
      "Thành viên trong nhóm cập nhật đề tài thành công",
    );
    check(
      (await call("DELETE", `/groups/${manhom}`, SV1)).status === 409,
      "Không cho xóa nhóm khi vẫn còn thành viên khác (409)",
    );

    await call("DELETE", `/groups/${manhom}/members/20210001`, SV1);
    const lastLeave = await call("DELETE", `/groups/${manhom}/members/20210002`, SV2);
    check(lastLeave.status === 200 && lastLeave.data.groupDeleted === true, "Thành viên cuối rời đi thì nhóm tự xóa mềm");
    check((await call("GET", `/groups/${manhom}`, SV1)).status === 404, "Nhóm trống đã xóa mềm trả 404");

    console.log("\n--- 6. Bộ định thời nhắc việc chống trùng, đánh dấu đã đọc & tắt nhắc (FR-09, FR-10) ---");
    const dueIn10h = new Date(Date.now() + 10 * 3600000).toISOString();
    const soonTask = await call("POST", "/assignments", SV1, {
      malh: 1,
      title: "Nộp slide thuyết trình",
      deadline: dueIn10h,
    });
    // Đăng ký một hoạt động diễn ra sau ~12h để kiểm tra nhắc hoạt động FR-10
    const actTarget = DEMO_ACTIVITIES[1]; // act-2 chưa đăng ký cho 20210001
    if (actTarget) {
      const tomorrow = new Date(Date.now() + 12 * 3600000);
      const pad = (n: number) => String(n).padStart(2, "0");
      const vnOffsetDate = new Date(tomorrow.getTime() + 7 * 3600000);
      actTarget.date = `${vnOffsetDate.getUTCFullYear()}-${pad(vnOffsetDate.getUTCMonth() + 1)}-${pad(vnOffsetDate.getUTCDate())}`;
      actTarget.time = `${pad(vnOffsetDate.getUTCHours())}:${pad(vnOffsetDate.getUTCMinutes())} - 23:59`;
      await call("POST", `/activities/${actTarget.id}/toggle`, SV1);
    }

    await runReminderSweep();
    const firstInbox = (await call("GET", "/notifications", SV1)).data;
    const countAfterFirst = firstInbox.items.length;
    check(
      firstInbox.items.some((n: any) => n.mabt === overdueTask.data.mabt && n.loai === "deadline_overdue"),
      "Sinh thông báo deadline_overdue cho bài quá hạn",
    );
    check(
      firstInbox.items.some((n: any) => n.mabt === soonTask.data.mabt && n.loai === "deadline_upcoming"),
      "Sinh thông báo deadline_upcoming cho bài còn 10h",
    );

    // Quét lặp lại nhiều lần không được phép tạo bản ghi trùng
    const dup1 = await runReminderSweep();
    const dup2 = await runReminderSweep();
    const secondInbox = (await call("GET", "/notifications", SV1)).data;
    check(dup1 === 0 && dup2 === 0 && secondInbox.items.length === countAfterFirst, "Không gửi trùng thông báo khi quét lặp lại");

    // Dời hạn: khóa chống trùng chứa mốc hạn nên phải được nhắc lại theo hạn mới (#44)
    const moved = await call("PUT", `/assignments/${soonTask.data.mabt}`, SV1, {
      deadline: new Date(Date.now() + 9 * 3600000).toISOString(),
    });
    const afterMove = await runReminderSweep();
    const movedInbox = (await call("GET", "/notifications", SV1)).data;
    check(
      moved.status === 200 && afterMove >= 1 && movedInbox.items.length > countAfterFirst,
      "Dời hạn nộp thì nhận lại nhắc nhở theo hạn mới",
      { status: moved.status, afterMove },
    );
    check((await runReminderSweep()) === 0, "Không đổi hạn thêm thì không gửi trùng");
    const stableCount = (await call("GET", "/notifications", SV1)).data.items.length;

    // Đánh dấu đã đọc 1 thông báo & chặn SV2 đọc thông báo của SV1
    const firstNotifId = secondInbox.items[0].matb;
    check(
      (await call("PATCH", `/notifications/${firstNotifId}/read`, SV2)).status === 404,
      "SV2 không đánh dấu được thông báo của SV1",
    );
    const readOne = await call("PATCH", `/notifications/${firstNotifId}/read`, SV1);
    check(readOne.status === 200 && readOne.data.daDoc === true, "Đánh dấu đã đọc 1 thông báo thành công");

    await call("PATCH", "/notifications/read-all", SV1);
    const afterReadAll = (await call("GET", "/notifications", SV1)).data;
    check(afterReadAll.unreadCount === 0, "Đánh dấu tất cả đã đọc đưa unreadCount về 0");

    // Tắt nhắc việc -> thêm bài khẩn cấp mới không được sinh thông báo
    const muted = await call("PUT", "/notifications/settings", SV1, {
      remindersEnabled: false,
      timezone: "UTC",
      leadHours: [48, 12, 2],
    });
    check(muted.status === 200 && muted.data.remindersEnabled === false && muted.data.timezone === "UTC", "Lưu cấu hình tắt nhắc việc & timezone UTC");

    await call("POST", "/assignments", SV1, {
      malh: 1,
      title: "Bài khẩn khi đã tắt chuông",
      deadline: new Date(Date.now() + 3600000).toISOString(),
    });
    // SV2 cùng lớp vẫn bật nhắc nên được phép nhận thông báo; chỉ kiểm tra hộp thư của SV1 (đã tắt)
    await runReminderSweep();
    const afterMutedInbox = (await call("GET", "/notifications", SV1)).data;
    check(
      afterMutedInbox.items.length === stableCount,
      "Không sinh thông báo mới cho SV1 khi đã tắt nhắc việc",
    );
    const sv2Inbox = (await call("GET", "/notifications", SV2)).data;
    check(
      sv2Inbox.items.some((n: any) => n.loai === "deadline_upcoming"),
      "SV2 vẫn bật nhắc nên vẫn nhận thông báo (cấu hình độc lập theo tài khoản)",
    );
  } finally {
    server.close();
  }

  console.log(`\nKết quả: ${passed} đạt, ${failed} lỗi`);
  process.exit(failed ? 1 : 0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
