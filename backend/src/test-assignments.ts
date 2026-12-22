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
  const GV = tokenOf(2, "gv_huong", "GV");
  const SV1 = tokenOf(3, "sv_20210001", "SV");

  let failed = 0;
  const check = (ok: boolean, label: string) => {
    console.log(`${ok ? "✅" : "❌"} ${label}`);
    if (!ok) failed++;
  };

  const res1 = await fetch(`${base}/assignments`, {
    headers: { Authorization: `Bearer ${SV1}` }
  });
  check(res1.status === 200, "Lấy danh sách bài tập thành công");

  const createRes = await fetch(`${base}/assignments`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${GV}`
    },
    body: JSON.stringify({
      malh: 1,
      loai: "Bài tập lớn Test 47",
      noiDung: "Nội dung bài tập test",
      deadline: "2026-12-31T23:59:59Z"
    })
  });
  check(createRes.status === 201 || createRes.status === 200, "Giảng viên tạo bài tập thành công");

  server.close();
  if (failed > 0) {
    console.error(`Assignment tests failed: ${failed} checks failed.`);
    process.exit(1);
  } else {
    console.log("✅ All Assignment tests passed!");
    process.exit(0);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
