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
