import "./test-env.js";
import assert from "node:assert/strict";
import http from "node:http";
import app from "./app.js";
import { client } from "./db/index.js";
import { DRL_CRITERIA } from "./data/drlCriteria.js";
import { classifyDrl, gainFrom, getRule, scoreRules } from "./utils/drl.utils.js";
import { categorize, htmlToText, isCurrent, mostRecent, toActivityEvent } from "./services/ctsv.parser.js";
import { inSemester, semesterOf } from "./utils/semester.js";

async function run() {
  // --- Khung tiêu chí ---
  const rules = DRL_CRITERIA.flatMap((s) => s.groups.flatMap((g) => g.rules));
  assert.equal(rules.length, 58);
  assert.equal(new Set(rules.map((r) => r.id)).size, 58);
  assert.equal(DRL_CRITERIA.reduce((n, s) => n + s.maxPoints, 0), 100);
  assert.throws(() => getRule(9999));

  // --- Công thức ---
  assert.equal(scoreRules([]).total, 0);
  assert.equal(scoreRules([143, 143]).total, 6, "một tiêu chí chỉ tính một lần");
  assert.equal(scoreRules([164, 165, 166]).total, 15, "trần nhóm 29 là 15");
  assert.equal(gainFrom([164], [165]), 0, "nhóm đã đầy thì không cộng thêm");
  assert.equal(gainFrom([114, 115], [116]), 3, "chỉ cộng phần còn lại dưới trần nhóm");
  assert.equal(scoreRules(rules.map((r) => r.id)).total, 100);
  assert.deepEqual(classifyDrl(0), { rank: "Kém", nextRankName: "Yếu", nextRankTarget: 35 });
  assert.deepEqual(classifyDrl(64), { rank: "Trung bình", nextRankName: "Khá", nextRankTarget: 65 });
  assert.deepEqual(classifyDrl(95), { rank: "Xuất sắc", nextRankName: null, nextRankTarget: 100 });
  console.log("✅ Công thức điểm rèn luyện");

  // --- Đọc dữ liệu CTSV ---
  assert.equal(htmlToText("<p>Ch&agrave;o&nbsp;bạn</p>\r\n<p><b>&Ocirc;n</b> &amp; thi &#8211; &ldquo;A&rdquo;</p>"), "Chào bạn\nÔn & thi – “A”");
  assert.equal(categorize("Hội thảo hướng nghiệp"), "career");
  assert.equal(categorize("Hoạt động thể thao"), "sports_arts");
  assert.equal(categorize("Giáo dục Chính trị & Tư tưởng"), "community");
  const event = toActivityEvent({
    AId: 7,
    AName: " Giải chạy ",
    StartTime: "2026-09-08 00:00:00",
    FinishTime: "2026-12-27 23:59:00",
    CriteriaLst: [{ CId: 135 }, { CId: 135 }, { CId: 73 }],
  });
  assert.equal(event.id, "ctsv-7", "mã cố định theo AId để nhập lại không tạo bản trùng");
  assert.deepEqual(event.criterionIds, [135], "bỏ mã trùng và mã của khung cũ");
  assert.equal(event.time, "08/09 00:00 - 27/12 23:59");
  assert.equal(isCurrent({ FinishTime: "2026-12-01 00:00:00", Deadline: "2026-12-31 00:00:00" }, "2026-12-22 00:00:00"), true);
  assert.equal(isCurrent({ FinishTime: "2026-12-01 00:00:00" }, "2026-12-22 00:00:00"), false);
  const starts = ["2026-04-06 00:00:00", "2026-12-25 00:00:00", "2026-09-08 00:00:00"].map((StartTime) => ({ StartTime }));
  assert.deepEqual(mostRecent(starts, 2), [starts[1], starts[2]], "mới nhất đứng trước");
  console.log("✅ Đọc hoạt động CTSV");

  // --- Học kỳ ---
  const semesters: [string, string | undefined][] = [
    ["2026-09-07", "20261"],
    ["2026-12-31", "20261"],
    ["2027-01-31", "20261"],
    ["2027-02-01", "20262"],
    ["2027-06-30", "20262"],
    ["2027-07-01", "20263"],
    ["2027-08-31", "20263"],
    ["2027-09-01", "20271"],
    ["", undefined],
    ["12/09/2026", undefined],
  ];
  for (const [date, expected] of semesters) assert.equal(semesterOf(date), expected, `học kỳ của "${date}"`);
  assert.equal(inSemester("2026-04-06", "20261"), false);
  assert.equal(inSemester("", "20261"), true, "không rõ ngày thì vẫn tính");
  console.log("✅ Suy ra học kỳ từ ngày");

  // --- API ---
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const base = `http://localhost:${(server.address() as { port: number }).port}/api/v1`;

  const call = async (method: string, path: string, token?: string) => {
    const res = await fetch(base + path, { method, headers: token ? { Authorization: `Bearer ${token}` } : {} });
    return { status: res.status, body: (await res.json()) as any };
  };
  const login = async (username: string, password: string) => {
    const res = await fetch(`${base}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    return ((await res.json()) as any).accessToken as string;
  };

  try {
    const student = await login("sv_20210001", "123456");
    const other = await login("sv_20210002", "123456");
    const admin = await login("admin", "admin123");

    assert.equal((await call("GET", "/activities")).status, 401);
    assert.equal((await call("POST", "/activities/act-2/toggle")).status, 401);
    assert.equal((await call("POST", "/activities/act-2/toggle", admin)).status, 403);

    const fresh = (await call("GET", "/activities/drl-summary?semester=20261", other)).body.data;
    assert.equal(fresh.totalDrl, 0, "sinh viên khác không thấy điểm của 20210001");

    const before = (await call("GET", "/activities/drl-summary?semester=20261", student)).body.data;
    assert.equal(before.totalDrl, 9, "act-1 (3) + act-4 (6) đã được xác nhận");
    assert.equal(before.projectedDrl, 12, "cộng thêm act-3 (3) đang đăng ký");

    assert.equal((await call("GET", "/activities/drl-summary?semester=abc", student)).status, 400);
    assert.equal(before.criteriaBreakdown[0].rules[0].groupMaxPoints, 15);

    const list = (await call("GET", "/activities?missingOnly=true", student)).body.data;
    assert.deepEqual(list.map((a: any) => a.id).sort(), ["act-2", "act-5", "act-6"]);

    assert.equal((await call("POST", "/activities/act-1/toggle", student)).status, 409, "đã tham gia thì không hủy");

    // Ghi nhận tham gia do chính sinh viên thực hiện; quản trị viên không có quyền này
    assert.equal((await call("POST", "/activities/act-2/attend", admin)).status, 403);
    assert.equal((await call("POST", "/activities/act-2/attend", undefined)).status, 401);
    assert.equal((await call("POST", "/activities/act-2/attend", student)).status, 409, "chưa đăng ký");
    assert.equal((await call("POST", "/activities/khong-co/attend", student)).status, 404);
    assert.equal((await call("POST", "/activities/act-2/toggle", student)).status, 200);
    assert.equal((await call("POST", "/activities/act-2/attend", student)).status, 200);
    const after = (await call("GET", "/activities/drl-summary?semester=20261", student)).body.data;
    assert.equal(after.totalDrl, 15);

    // Chưa tới ngày diễn ra thì chưa ghi nhận được (truyền ngày giả định để không phụ thuộc đồng hồ máy)
    const { activityService } = await import("./services/activity.service.js");
    await assert.rejects(
      () => activityService.attend(20210001, "act-6", 3, new Date("2026-01-01T00:00:00Z")),
      (e: any) => e.statusCode === 409 && /chưa diễn ra/.test(e.message)
    );

    // Từ chối nghiệp vụ không được làm sập kết nối CSDL
    assert.equal((await call("POST", "/activities/act-2/toggle", student)).status, 409);
    assert.equal((await call("POST", "/activities/khong-co/toggle", student)).status, 404);

    // Đăng ký rồi hủy trả số lượng về như cũ
    const countOf = async () =>
      (await call("GET", "/activities", other)).body.data.find((a: any) => a.id === "act-5").registeredCount;
    const start = await countOf();
    await call("POST", "/activities/act-5/toggle", other);
    assert.equal(await countOf(), start + 1);
    await call("POST", "/activities/act-5/toggle", other);
    assert.equal(await countOf(), start);

    if (process.env.TEST_DATABASE_URL) {
      const [row] = await client`
        SELECT trang_thai, nguoi_xac_nhan FROM tham_gia_hoat_dong WHERE mahd = 'act-2' AND masv = 20210001`;
      assert.equal(row?.trang_thai, "DaThamGia", "dữ liệu phải nằm trong CSDL, không phải bộ nhớ");
      assert.ok(row.nguoi_xac_nhan, "ghi lại người xác nhận");

      // Một chỗ trống, hai người đăng ký cùng lúc: chỉ một người được
      await client`UPDATE hoat_dong SET so_luong_toi_da = so_luong_dang_ky + 1 WHERE mahd = 'act-6'`;
      const race = await Promise.all([student, other].map((t) => call("POST", "/activities/act-6/toggle", t)));
      assert.deepEqual(race.map((r) => r.status).sort(), [200, 409]);
      console.log("✅ Dữ liệu được lưu trong CSDL, không vượt số lượng tối đa");
    }
    console.log("✅ API hoạt động & điểm rèn luyện");
  } finally {
    server.close();
  }
}

run()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌", error);
    process.exit(1);
  });
