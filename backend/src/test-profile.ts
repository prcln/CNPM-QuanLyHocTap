// UC004: sinh viên xem và cập nhật hồ sơ cá nhân của chính mình, đổi mật khẩu.
import "./test-env.js";
import app from "./app.js";
import http from "http";
import assert from "node:assert/strict";
import { generateAccessToken } from "./utils/jwt.utils.js";

async function main() {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const base = `http://localhost:${(server.address() as { port: number }).port}/api/v1`;
  const SV = generateAccessToken({ matk: 3, username: "sv_20210001", role: "SV" });
  const GV = generateAccessToken({ matk: 2, username: "gv_huong", role: "GV" });
  const call = async (method: string, path: string, body?: unknown, token: string | null = SV) => {
    const res = await fetch(base + path, {
      method,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, json: (await res.json()) as any };
  };

  try {
    console.log("[1] Cần đăng nhập và đúng vai trò SV");
    assert.equal((await call("GET", "/students/me", undefined, null)).status, 401);
    assert.equal((await call("PUT", "/students/me", { hoten: "X" }, null)).status, 401);
    assert.equal((await call("GET", "/students/me", undefined, GV)).status, 403);
    assert.equal((await call("PUT", "/students/me", { hoten: "X" }, GV)).status, 403);

    console.log("[2] Mở trang hồ sơ trả đúng hồ sơ của chính mình");
    const me = await call("GET", "/students/me");
    assert.equal(me.status, 200);
    const masv = me.json.data.masv;
    assert.ok(masv);

    console.log("[3] Sửa thông tin được phép và lưu lại");
    const ok = await call("PUT", "/students/me", { hoten: "Nguyễn Văn Thử", email: "thu@sis.hust.edu.vn", ngaySinh: "2004-05-20", gioiTinh: "Nam" });
    assert.equal(ok.status, 200, JSON.stringify(ok.json));
    assert.equal(ok.json.data.hoten, "Nguyễn Văn Thử");
    const again = await call("GET", "/students/me");
    assert.equal(again.json.data.hoten, "Nguyễn Văn Thử", "đọc lại thấy giá trị mới");
    assert.equal(again.json.data.masv, masv, "mã sinh viên không đổi");

    console.log("[4] Từ chối dữ liệu sai");
    assert.equal((await call("PUT", "/students/me", { hoten: "   " })).status, 400, "họ tên trống");
    assert.equal((await call("PUT", "/students/me", { email: "khong-hop-le" })).status, 400, "email sai");
    assert.equal((await call("PUT", "/students/me", { ngaySinh: "2099-01-01" })).status, 400, "ngày sinh tương lai");
    assert.equal((await call("PUT", "/students/me", { ngaySinh: "20/05/2004" })).status, 400, "ngày sinh sai định dạng");
    assert.equal((await call("PUT", "/students/me", { gioiTinh: "x".repeat(20) })).status, 400, "giới tính quá dài");

    console.log("[5] Không sửa được trường hệ thống (mã SV, CPA, tài khoản)");
    await call("PUT", "/students/me", { hoten: "Nguyễn Văn Thử", masv: 99999999, cpa: "4.00", matk: 1 });
    const after = await call("GET", "/students/me");
    assert.equal(after.json.data.masv, masv);
    assert.notEqual(after.json.data.cpa, "4.00");

    console.log("[6] Đổi mật khẩu: sai mật khẩu hiện tại bị từ chối, mật khẩu mới quá ngắn bị từ chối");
    assert.equal((await call("POST", "/auth/change-password", { currentPassword: "sai-roi", newPassword: "matkhau-moi" })).status >= 400, true);
    assert.equal((await call("POST", "/auth/change-password", { currentPassword: "123456", newPassword: "123" })).status, 400);

    console.log("Tất cả test hồ sơ cá nhân đạt.");
  } finally {
    server.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
