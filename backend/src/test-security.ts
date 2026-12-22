// #42, #43: chống dò mật khẩu, không tin X-Forwarded-For, ghi CSDL lỗi phải trả 503.
import "./test-env.js";
import app from "./app.js";
import http from "http";
import assert from "node:assert/strict";
import { rateLimitKey } from "./middlewares/rateLimit.middleware.js";
import { generateAccessToken } from "./utils/jwt.utils.js";
import { accountRepository } from "./repositories/account.repository.js";
import { studentRepository } from "./repositories/student.repository.js";

async function main() {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const base = `http://localhost:${(server.address() as { port: number }).port}/api/v1/auth/login`;
  const login = (username: string, password: string, headers: Record<string, string> = {}) =>
    fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify({ username, password }),
    });

  try {
    console.log("[1] 5 lần sai liên tiếp -> lần 6 bị 429 + Retry-After, kể cả đúng mật khẩu");
    for (let i = 0; i < 5; i++) assert.equal((await login("sv_20210001", "sai")).status, 401);
    const blocked = await login("sv_20210001", "sai");
    assert.equal(blocked.status, 429);
    assert.ok(Number(blocked.headers.get("retry-after")) >= 1, "thiếu Retry-After");
    assert.equal((await login("sv_20210001", "123456")).status, 429);

    console.log("[2] Tài khoản khác cùng IP không bị chặn lẫn nhau");
    assert.equal((await login("sv_20210002", "sai")).status, 401);
    assert.equal((await login("admin", "admin123")).status, 200);

    console.log("[3] Giả X-Forwarded-For không né được giới hạn theo tài khoản");
    for (let i = 0; i < 5; i++) assert.equal((await login("gv_huong", "sai", { "X-Forwarded-For": `10.0.0.${i}` })).status, 401);
    assert.equal((await login("gv_huong", "sai", { "X-Forwarded-For": "10.9.9.9" })).status, 429);

    console.log("[4] Giả X-Forwarded-For không né được giới hạn theo IP");
    let lastStatus = 0;
    for (let i = 0; i < 40; i++) lastStatus = (await login(`ghost_${i}`, "sai", { "X-Forwarded-For": `172.16.0.${i}` })).status;
    assert.equal(lastStatus, 429);

    console.log("[5] Hạn mức theo tài khoản khi có token hợp lệ, theo IP khi token sai");
    const req = (authorization?: string) =>
      ({ headers: { authorization, "x-forwarded-for": "1.2.3.4" }, ip: "9.9.9.9", socket: {} }) as never;
    assert.equal(rateLimitKey(req(`Bearer ${generateAccessToken({ matk: 7, username: "x", role: "SV" })}`)), "user:7");
    assert.equal(rateLimitKey(req("Bearer rac")), "ip:9.9.9.9");
    assert.equal(rateLimitKey(req()), "ip:9.9.9.9");

    console.log("[6] Mất CSDL ở môi trường thật: ghi trả 503, không báo thành công");
    const keep = { fallback: process.env.ALLOW_MEMORY_FALLBACK, env: process.env.NODE_ENV };
    process.env.ALLOW_MEMORY_FALLBACK = "false";
    process.env.NODE_ENV = "production";
    try {
      await assert.rejects(accountRepository.create({ username: "khong_luu", password: "x", role: "SV" }), { statusCode: 503 });
      await assert.rejects(studentRepository.create({ masv: 29999999, matk: 99, hoten: "Khong Luu" }), { statusCode: 503 });
    } finally {
      process.env.ALLOW_MEMORY_FALLBACK = keep.fallback;
      if (keep.env === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = keep.env;
    }
    assert.equal(await accountRepository.findByUsername("khong_luu"), null);

    console.log("\nTất cả test bảo mật đạt.");
  } finally {
    server.close();
  }
}

main().then(() => process.exit(0), (err) => { console.error(err); process.exit(1); });
