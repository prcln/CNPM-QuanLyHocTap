// Test cho Issue 22 (FR-03): phạm vi xem lớp, đăng ký/hủy, ràng buộc và soft delete.
import "./test-env.js";
import app from "./app.js";
import { Server } from "http";
import { generateAccessToken } from "./utils/jwt.utils.js";

const PORT = 3097;
const base = `http://localhost:${PORT}/api/v1`;

const tokenOf = (matk: number, username: string, role: string) => generateAccessToken({ matk, username, role });
const AD = tokenOf(1, "admin", "AD");
const GV = tokenOf(2, "gv_huong", "GV");
const SV1 = tokenOf(3, "sv_20210001", "SV");
const SV2 = tokenOf(4, "sv_20210002", "SV");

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

async function call(method: string, path: string, token?: string, body?: unknown) {
  const res = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json: any = await res.json();
  return { status: res.status, data: json.data };
}

const ids = (data: any[]) => data.map((c) => c.malh).sort();
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

async function run() {
  const server: Server = await new Promise((resolve) => {
    const s = app.listen(PORT, () => resolve(s));
  });

  try {
    console.log("\n--- Phạm vi xem lớp ---");
    check((await call("GET", "/classes")).status === 401, "Chưa đăng nhập không xem được lớp");
    const mine = await call("GET", "/classes", SV1);
    check(same(ids(mine.data), [1, 2, 3]), "SV chỉ thấy lớp mình tham gia", ids(mine.data));
    const taught = await call("GET", "/classes", GV);
    check(same(ids(taught.data), [1, 2, 4]), "GV chỉ thấy lớp phụ trách", ids(taught.data));
    check((await call("GET", "/classes", AD)).data.length === 4, "AD thấy tất cả lớp");
    check((await call("GET", "/classes/4", SV1)).status === 403, "SV không xem được lớp ngoài");
    check((await call("GET", "/classes/3/grades", GV)).status === 403, "GV không xem điểm lớp không phụ trách");
    check((await call("POST", "/classes/3/grades", GV, { masv: 20210001, diemQt: 5 })).status === 403, "GV không chấm lớp không phụ trách");
    check((await call("GET", "/classes/1/students", GV)).status === 200, "GV xem được danh sách lớp mình dạy");
    check((await call("GET", "/classes/4/students", SV1)).status === 403, "SV ngoài lớp không xem được danh sách lớp");

    console.log("\n--- Quyền quản trị ---");
    check((await call("DELETE", "/courses/MI1110", SV1)).status === 403, "SV không xóa được học phần");
    check((await call("POST", "/courses", GV, { mahp: "XX1000", ten: "X" })).status === 403, "GV không tạo được học phần");

    console.log("\n--- Đăng ký / hủy lớp ---");
    check((await call("GET", "/classes/open", SV1)).data.length === 4, "SV xem được danh mục lớp mở");
    check((await call("POST", "/students/me/classes/999", SV1)).status === 404, "Đăng ký lớp không tồn tại bị từ chối");
    check((await call("POST", "/students/me/classes/1", SV1)).status === 409, "Đăng ký trùng bị từ chối");
    check((await call("POST", "/students/me/classes/4", SV1)).status === 200, "Đăng ký lớp mới thành công");
    check(ids((await call("GET", "/students/me/classes", SV1)).data).includes(4), "Lớp mới hiện trong lớp của tôi");
    check((await call("GET", "/classes/4", SV1)).status === 200, "Sau đăng ký xem được chi tiết lớp");
    check((await call("DELETE", "/students/me/classes/4", SV1)).status === 200, "Hủy đăng ký thành công");
    check((await call("DELETE", "/students/me/classes/4", SV1)).status === 404, "Hủy lớp không tham gia bị từ chối");

    console.log("\n--- Ràng buộc ---");
    const cls = { mahp: "IT3040", malop: "150001", hocKy: "20261", loai: "BT" };
    check((await call("POST", "/classes", AD, { ...cls, malop: "145678" })).status === 409, "Trùng mã lớp trong học kỳ bị từ chối");
    check((await call("POST", "/classes", AD, { ...cls, mahp: "NOPE" })).status === 404, "Học phần không tồn tại bị từ chối");
    check((await call("POST", "/classes", AD, { ...cls, trongsoQt: 2 })).status === 400, "Trọng số ngoài 0..1 bị từ chối");
    check((await call("POST", "/classes", AD, { ...cls, malhLt: 2 })).status === 400, "malhLt khác học phần bị từ chối");
    const created = await call("POST", "/classes", AD, { ...cls, malhLt: 1 });
    check(created.status === 201 && created.data.malhLt === 1, "Tạo lớp BT gắn với lớp LT hợp lệ", created);

    console.log("\n--- Kiểm tra bảo mật và toàn vẹn dữ liệu (Issue #41) ---");
    check((await call("PUT", "/courses/IT3040", SV1, { ten: "Hacked Course" })).status === 403, "SV không được sửa học phần dùng chung");
    check((await call("PUT", "/classes/2", SV1, { trongsoQt: 0.9 })).status === 403, "SV không được sửa trọng số lớp học dùng chung");
    const sv2GpaBefore = (await call("GET", "/students/me/gpa", SV2)).data.gpa4;
    await call("POST", "/students/me/classes/4", SV1);
    await call("DELETE", "/students/me/classes/4", SV1);
    const sv2GpaAfter = (await call("GET", "/students/me/gpa", SV2)).data.gpa4;
    check(sv2GpaBefore === sv2GpaAfter, "Thao tác của SV1 không làm đổi GPA/CPA của SV2");
    check((await call("POST", "/courses", AD, { mahp: "IT3080", ten: "Recreate Deleted" })).status === 409, "Không thể tự động khôi phục học phần đã xóa mềm bằng tạo mới");
    const gradesBefore = (await call("GET", "/students/me/grades", SV2)).data.length;
    check((await call("DELETE", "/classes/1", AD)).status === 200, "AD xóa mềm lớp");
    check((await call("DELETE", "/classes/1", AD)).status === 404, "Xóa lần hai trả 404");
    check(!ids((await call("GET", "/students/me/classes", SV2)).data).includes(1), "Lớp đã xóa không còn trong lớp của tôi");
    check((await call("GET", "/students/me/grades", SV2)).data.length === gradesBefore, "Điểm của sinh viên còn nguyên");
    check((await call("GET", "/classes/1/grades", AD)).data.length > 0, "AD vẫn tra được điểm của lớp đã xóa");
    check((await call("GET", "/classes/1/grades", GV)).status === 404, "GV không còn truy cập lớp đã xóa");
    check((await call("DELETE", "/courses/IT3080", AD)).status === 200, "AD xóa mềm học phần");
    check((await call("GET", "/courses/IT3080", AD)).status === 404, "Học phần đã xóa bị ẩn khỏi danh mục");
    check((await call("GET", "/classes/2", AD)).status === 200, "Lớp đã mở của học phần đó vẫn còn");
  } catch (error) {
    failed++;
    console.error("Lỗi khi chạy test:", error);
  } finally {
    server.close();
  }

  console.log(`\n🏁 ${passed} PASSED, ${failed} FAILED`);
  process.exit(failed > 0 ? 1 : 0);
}

run();
