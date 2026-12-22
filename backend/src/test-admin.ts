// #45: kiểm tra dữ liệu API quản trị + thu hồi phiên; #44: bộ quét nhắc việc đi hết mọi trang.
import "./test-env.js";
import app from "./app.js";
import http from "http";
import assert from "node:assert/strict";
import { generateAccessToken, hashToken } from "./utils/jwt.utils.js";
import { studentRepository } from "./repositories/student.repository.js";
import { refreshTokenRepository } from "./repositories/refreshToken.repository.js";
import { notificationRepository } from "./repositories/notification.repository.js";
import { runReminderSweep } from "./services/reminder.scheduler.js";

async function main() {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const base = `http://localhost:${(server.address() as { port: number }).port}/api/v1`;
  const AD = generateAccessToken({ matk: 1, username: "admin", role: "AD" });
  const call = async (method: string, path: string, body?: unknown, token = AD) => {
    const res = await fetch(base + path, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, json: (await res.json()) as any };
  };

  try {
    console.log("[1] POST /accounts từ chối dữ liệu sai");
    assert.equal((await call("POST", "/accounts", { username: "abc", password: "123456", role: "HACKER" })).status, 400);
    assert.equal((await call("POST", "/accounts", { username: "abc", password: "123456" })).status, 400);
    assert.equal((await call("POST", "/accounts", { username: "sv_moi", password: "123456", role: "SV" })).status, 400, "SV thiếu masv/hoten");
    assert.equal((await call("POST", "/accounts", { username: "gv_moi", password: "123456", role: "GV", hoten: "X" })).status, 400, "vai trò GV không còn được chấp nhận");
    assert.equal((await call("POST", "/accounts", { username: "sv_moi", password: "123456", role: "SV", masv: "123", hoten: "An" })).status, 400);

    console.log("[2] Tạo SV kèm hồ sơ, đăng nhập và dùng được ngay");
    const created = await call("POST", "/accounts", { username: "sv_30000001", password: "matkhau1", role: "SV", masv: 30000001, hoten: "Lê Văn Mới", email: "moi@x.vn" });
    assert.equal(created.status, 201, JSON.stringify(created.json));
    assert.ok(!("password" in created.json.data));
    const login = await fetch(`${base}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "sv_30000001", password: "matkhau1" }),
    });
    assert.equal(login.status, 200);
    const sv = (await login.json()) as any;
    const me = await call("GET", "/students/me", undefined, sv.accessToken);
    assert.equal(me.status, 200, "hồ sơ phải tồn tại");
    assert.equal(me.json.data.masv, 30000001);

    console.log("[3] Trùng -> 409");
    assert.equal((await call("POST", "/accounts", { username: "sv_30000001", password: "matkhau1", role: "SV", masv: 30000002, hoten: "A" })).status, 409);
    assert.equal((await call("POST", "/accounts", { username: "sv_khac", password: "matkhau1", role: "SV", masv: 30000001, hoten: "A" })).status, 409);

    console.log("[4] POST /students: thiếu masv/matk -> 400; matk không tồn tại -> 404; đã có hồ sơ -> 409; cột lạ bị bỏ qua");
    assert.equal((await call("POST", "/students", { hoten: "Không mã" })).status, 400);
    assert.equal((await call("POST", "/students", { masv: 30000009, matk: 99999, hoten: "A" })).status, 404);
    assert.equal((await call("POST", "/students", { masv: 30000009, matk: created.json.data.matk, hoten: "A" })).status, 409);
    const upd = await call("PUT", "/students/30000001", { hoten: "Lê Mới Sửa", cpa: "9.99", matk: 1, deletedAt: "2020-01-01" });
    assert.equal(upd.status, 200);
    assert.equal(upd.json.data.hoten, "Lê Mới Sửa");
    assert.notEqual(upd.json.data.cpa, "9.99", "không cho sửa cpa");
    assert.equal(upd.json.data.matk, created.json.data.matk, "không cho đổi matk");
    assert.equal((await call("PUT", "/students/30000001", { email: "khong-hop-le" })).status, 400);
    assert.equal((await call("PUT", "/students/30000001", { cpa: "9" })).status, 400, "không có trường hợp lệ");

    console.log("[5] Đổi mật khẩu/vai trò, xóa tài khoản -> thu hồi phiên");
    const refresh = async (token: string) => {
      await refreshTokenRepository.save({ matk: created.json.data.matk, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 1e6) });
    };
    await refresh("tok-a");
    assert.equal((await call("PUT", `/accounts/${created.json.data.matk}`, { password: "matkhau2" })).status, 200);
    assert.ok((await refreshTokenRepository.findByHash(hashToken("tok-a")))?.revokedAt, "đổi mật khẩu phải thu hồi phiên");
    await refresh("tok-b");
    assert.equal((await call("PUT", `/accounts/${created.json.data.matk}`, { role: "XYZ" })).status, 400);
    assert.equal((await call("PUT", `/accounts/${created.json.data.matk}`, { role: "SV" })).status, 200);
    assert.equal((await refreshTokenRepository.findByHash(hashToken("tok-b")))?.revokedAt ?? null, null, "role không đổi thì giữ phiên");
    assert.equal((await call("DELETE", `/accounts/${created.json.data.matk}`)).status, 200);
    assert.ok((await refreshTokenRepository.findByHash(hashToken("tok-b")))?.revokedAt, "xóa tài khoản phải thu hồi phiên");

    console.log("[6] Bộ quét nhắc việc đi hết mọi trang (> 500 sinh viên)");
    for (let i = 0; i < 520; i++) {
      await studentRepository.create({ masv: 40000000 + i, matk: 5000 + i, hoten: `SV ${i}` });
    }
    const seen = new Set<number>();
    const original = notificationRepository.getSettings.bind(notificationRepository);
    notificationRepository.getSettings = async (matk: number) => {
      seen.add(matk);
      return original(matk);
    };
    await runReminderSweep();
    notificationRepository.getSettings = original;
    for (let i = 0; i < 520; i++) assert.ok(seen.has(5000 + i), `bỏ sót sinh viên thứ ${i}`);

    console.log("\nTất cả test quản trị đạt.");
  } finally {
    server.close();
  }
}

main().then(() => process.exit(0), (err) => { console.error(err); process.exit(1); });
