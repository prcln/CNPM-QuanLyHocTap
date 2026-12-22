import "./test-env.js";
process.env.NODE_ENV = "test";
import app from "./app.js";
import { Server } from "http";
import { generateAccessToken } from "./utils/jwt.utils.js";

async function run() {
  const server: Server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const port = (server.address() as any).port;
  const base = `http://127.0.0.1:${port}/api/v1`;

  const tokenOf = (matk: number, username: string, role: string) => generateAccessToken({ matk, username, role });
  const SV1 = tokenOf(3, "sv_20210001", "SV");
  const AD = tokenOf(1, "admin", "AD");

  let failed = 0;
  const check = (ok: boolean, label: string) => {
    console.log(`${ok ? "✅" : "❌"} ${label}`);
    if (!ok) failed++;
  };

  // 1. Get activities as student
  const res1 = await fetch(`${base}/activities`, {
    headers: { Authorization: `Bearer ${SV1}` }
  });
  check(res1.status === 200, "Sinh viên lấy danh sách hoạt động thành công");

  // 2. Create activity as admin
  const newActRes = await fetch(`${base}/activities`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${AD}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      id: "act-test-99",
      title: "Hội thảo Test Hoạt Động",
      organizer: "Khoa CNTT",
      category: "academic",
      criterionIds: [121],
      date: "2026-11-01",
      time: "09:00",
      location: "P.101 C9",
      maxParticipants: 100,
      description: "Mô tả test",
    }),
  });
  check(newActRes.status === 201 || newActRes.status === 200, "Quản trị viên tạo hoạt động mới thành công");

  // 3. Update activity as admin
  const updateRes = await fetch(`${base}/activities/act-test-99`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${AD}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      title: "Hội thảo Test Hoạt Động (Đã cập nhật)",
      description: "Cập nhật mô tả & gửi thông báo",
    }),
  });
  check(updateRes.status === 200, "Cập nhật hoạt động thành công (gửi thông báo cho sinh viên đăng ký)");

  // 4. Student registers
  const regRes = await fetch(`${base}/activities/act-test-99/register`, {
    method: "POST",
    headers: { Authorization: `Bearer ${SV1}` },
  });
  check(regRes.status === 200, "Sinh viên đăng ký hoạt động thành công");

  // 5. Student records own attendance (event date is in the past)
  const attendRes = await fetch(`${base}/activities/act-test-99/attend`, {
    method: "POST",
    headers: { Authorization: `Bearer ${SV1}` },
  });
  check(attendRes.status === 200, "Sinh viên tự ghi nhận tham gia thành công");

  // 6. Delete activity
  const delRes = await fetch(`${base}/activities/act-test-99`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${AD}` },
  });
  check(delRes.status === 200, "Xóa/hủy hoạt động thành công");

  // 7. AC-US24-02: hoạt động sắp tới bị sửa hoặc hủy thì sinh viên đã đăng ký nhận thông báo
  const api = async (method: string, path: string, token: string, body?: unknown) => {
    const r = await fetch(`${base}${path}`, {
      method, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: r.status, data: ((await r.json()) as any).data };
  };
  const SV2 = tokenOf(4, "sv_20210002", "SV");
  const titles = async (token: string) => (await api("GET", "/notifications", token)).data.items.map((n: any) => n.tieuDe as string);
  const future = new Date(Date.now() + 60 * 86400_000).toISOString().slice(0, 10);
  await api("POST", "/activities", AD, {
    id: "act-test-98", title: "Hội thảo Sắp Tới", organizer: "Khoa CNTT", category: "academic", criterionIds: [121],
    date: future, time: "09:00", location: "P.101 C9", maxParticipants: 100, description: "x",
  });
  await api("POST", "/activities/act-test-98/register", SV1);
  await api("PUT", "/activities/act-test-98", AD, { description: "Chỉ đổi mô tả" });
  check(!(await titles(SV1)).some((t: string) => t.includes("Hội thảo Sắp Tới")), "Chỉ đổi mô tả thì không gửi thông báo");
  await api("PUT", "/activities/act-test-98", AD, { location: "Hội trường C2" });
  check((await titles(SV1)).includes("Hoạt động thay đổi: Hội thảo Sắp Tới"), "Đổi địa điểm thì SV đã đăng ký nhận thông báo");
  check(!(await titles(SV2)).some((t: string) => t.includes("Hội thảo Sắp Tới")), "SV chưa đăng ký không nhận thông báo");
  await api("DELETE", "/activities/act-test-98", AD);
  check((await titles(SV1)).includes("Hoạt động đã hủy: Hội thảo Sắp Tới"), "Hủy hoạt động thì SV đã đăng ký nhận thông báo");

  server.close();
  if (failed > 0) {
    console.error(`Activity tests failed: ${failed} checks failed.`);
    process.exit(1);
  } else {
    console.log("✅ All Activity management tests passed!");
    process.exit(0);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
