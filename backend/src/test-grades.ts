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
  const GV = tokenOf(2, "gv_huong", "GV");

  let failed = 0;
  const check = (ok: boolean, label: string) => {
    console.log(`${ok ? "✅" : "❌"} ${label}`);
    if (!ok) failed++;
  };

  const res1 = await fetch(`${base}/students/me/grades`, {
    headers: { Authorization: `Bearer ${SV1}` }
  });
  check(res1.status === 200, "Sinh viên xem bảng điểm cá nhân thành công");

  const res2 = await fetch(`${base}/classes/1/grades`, {
    headers: { Authorization: `Bearer ${GV}` }
  });
  check(res2.status === 200, "Giảng viên xem bảng điểm lớp thành công");

  server.close();
  if (failed > 0) {
    console.error(`Grade tests failed: ${failed} checks failed.`);
    process.exit(1);
  } else {
    console.log("✅ All Grade tests passed!");
    process.exit(0);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
