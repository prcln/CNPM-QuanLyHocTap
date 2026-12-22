/**
 * NFR-08: nhiều sinh viên dùng đồng thời. Mỗi người có token riêng và gửi liên tục các request đọc của
 * cổng học tập (không có thời gian nghỉ, nên nặng hơn người dùng thật cùng số lượng).
 *
 *   TEST_DATABASE_URL=postgresql://... npm run test:load        (CSDL vứt đi, đã migrate + seed)
 */
import "./test-env.js";
process.env.NODE_ENV = "production";
process.env.ALLOW_MEMORY_FALLBACK = "true";
import type { AddressInfo } from "net";

const LEVELS = [10, 20, 50];
const ROUNDS = 4;
const PATHS = [
  "/students/me", "/students/me/classes", "/students/me/grades", "/students/me/gpa",
  "/students/me/schedule", "/assignments", "/activities", "/notifications",
];
const TARGET = { users: 20, p95: 200 };

async function run() {
  const log = console.log;
  const { default: app }: any = await import("./app.js");
  const { generateAccessToken } = await import("./utils/jwt.utils.js");
  const { isDbConnected } = await import("./db/index.js");
  const { accountRepository } = await import("./repositories/account.repository.js");
  const server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
  log(`CSDL: ${(await isDbConnected()) ? "PostgreSQL" : "bộ nhớ"}`);

  // Tạo đủ tài khoản, mỗi người một môn và một đầu điểm để truy vấn có dữ liệu
  const tokens: string[] = [];
  for (let i = 0; i < Math.max(...LEVELS); i++) {
    const username = `tai_${i}`;
    let acc = await accountRepository.findByUsername(username);
    if (!acc) {
      const res = await fetch(`${base}/auth/register`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password: "matkhau123", hoten: `Sinh viên tải ${i}`, masv: String(20990000 + i), email: `t${i}@example.com` }),
      });
      if (res.status !== 201) throw new Error(`Không tạo được tài khoản: ${res.status}`);
      acc = await accountRepository.findByUsername(username);
    }
    const token = generateAccessToken({ matk: acc!.matk, username, role: "SV" });
    const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
    const cls = (await (await fetch(`${base}/students/me/classes`, { method: "POST", headers, body: JSON.stringify({ mahp: `TL${1000 + i}`, ten: `Môn tải ${i}`, tinChiDaoTao: 3, hocKy: "20261" }) })).json()) as any;
    if (cls.data?.malh) await fetch(`${base}/students/me/grades/${cls.data.malh}`, { method: "PUT", headers, body: JSON.stringify({ diemQt: 8, diemCk: 7.5 }) });
    tokens.push(token);
  }

  let ok = true;
  for (const users of LEVELS) {
    const times: number[] = [];
    let failed = 0;
    const start = performance.now();
    await Promise.all(
      tokens.slice(0, users).map(async (token) => {
        for (let r = 0; r < ROUNDS; r++) {
          for (const path of PATHS) {
            const t = performance.now();
            const res = await fetch(base + path, { headers: { Authorization: `Bearer ${token}` } });
            await res.arrayBuffer();
            times.push(performance.now() - t);
            if (res.status !== 200) failed++;
          }
        }
      }),
    );
    const seconds = (performance.now() - start) / 1000;
    times.sort((a, b) => a - b);
    const pct = (p: number) => times[Math.min(times.length - 1, Math.floor((p / 100) * times.length))].toFixed(1);
    log(`KQ ${users} người: ${times.length} request, lỗi ${failed}, p50 ${pct(50)} ms, p95 ${pct(95)} ms, p99 ${pct(99)} ms, ${(times.length / seconds).toFixed(0)} req/s`);
    if (users === TARGET.users && (failed > 0 || Number(pct(95)) > TARGET.p95)) ok = false;
  }
  log(ok ? `Đạt: ${TARGET.users} người đồng thời, không lỗi, p95 ≤ ${TARGET.p95} ms` : "Không đạt mục tiêu NFR-08");
  process.exit(ok ? 0 : 1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
