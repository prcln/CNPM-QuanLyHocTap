// Test ghi dữ liệu: luôn chạy trên bộ nhớ tạm, không bao giờ chạm CSDL thật trong .env
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = "postgresql://x:x@127.0.0.1:1/none";
process.env.DIRECT_URL = process.env.DATABASE_URL;

async function run() {
  const { default: app } = require("./app.js");
  // Mở circuit breaker một lần, nếu không mỗi truy vấn lại chờ kết nối thất bại
  await require("./db/index.js").isDbConnected();
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}/api/v1`;
  let failed = 0;
  const check = (ok: boolean, label: string, extra: unknown = "") => {
    console.log(`${ok ? "✅" : "❌"} ${label}${ok ? "" : ` → ${extra}`}`);
    if (!ok) failed++;
  };

  const call = async (method: string, path: string, token?: string, body?: object) => {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json: any = await res.json().catch(() => ({}));
    return { status: res.status, data: json.data, message: String(json.message ?? ""), token: json.accessToken };
  };
  const login = async (username: string, password: string) =>
    (await call("POST", "/auth/login", undefined, { username, password })).token as string;

  const sv = await login("sv_20210001", "123456");
  const ad = await login("admin", "admin123");
  const classes = (list: any[]) => [...new Set(list.map((s) => s.malh))].sort();
  const expect = async (label: string, status: number, ...args: Parameters<typeof call>) => {
    const res = await call(...args);
    check(res.status === status, label, `${res.status} ${res.message}`);
    return res;
  };

  console.log("--- Phân quyền ---");
  await expect("Chưa đăng nhập không xem được lịch", 401, "GET", "/schedules");
  const mine = await call("GET", "/students/me/schedule", sv);
  check(String(classes(mine.data)) === "1,2,3", "SV chỉ thấy lớp đang học", classes(mine.data));
  check(mine.data[0].gioBatDau === "06:45" && mine.data[0].gioKetThuc === "09:10", "Đổi tiết ra giờ");
  check(String(classes((await call("GET", "/schedules", sv)).data)) === "1,2,3", "/schedules cũng giới hạn theo quyền");
  await expect("SV không xem được lịch lớp khác", 404, "GET", "/schedules/4", sv);
  await expect("SV không xem được lịch của sinh viên khác", 403, "GET", "/students/20210002/schedule", sv);
  await expect("AD xem được lịch của sinh viên", 200, "GET", "/students/20210001/schedule", ad);
  await expect("SV không tạo được lịch", 403, "POST", "/classes/3/schedule", sv, {});

  console.log("--- Kiểm tra dữ liệu và phòng ---");
  const slot = (over: object = {}) => ({
    ngayTrongTuan: 7, tietBatDau: 1, tietKetThuc: 2, diaDiem: "D9", phongHoc: "D9-101", ...over,
  });
  for (const [label, over] of [
    ["Tiết kết thúc trước tiết bắt đầu", { tietBatDau: 4, tietKetThuc: 3 }],
    ["Thứ không hợp lệ", { ngayTrongTuan: 9 }],
    ["Tiết ngoài 1-12", { tietKetThuc: 13 }],
    ["Thiếu địa điểm", { diaDiem: "  " }],
    ["Phòng có ký tự lạ", { phongHoc: "<script>" }],
    ["Phòng quá dài", { phongHoc: "A".repeat(51) }],
    ["Tuần ngoài học kỳ", { tuanHoc: [21] }],
  ] as const) {
    await expect(`${label} bị từ chối`, 400, "POST", "/classes/3/schedule", ad, slot(over));
  }
  const noRoom = await expect("Phòng để trống được chấp nhận", 201, "POST", "/classes/3/schedule", ad, slot({ phongHoc: "" }));
  check(noRoom.data?.phongHoc === null, "Phòng trống lưu là null");
  await expect("Hai buổi không có phòng không tính trùng phòng", 201, "POST", "/classes/4/schedule", ad, slot({ phongHoc: null }));

  console.log("--- Trùng lịch ---");
  await expect("Trùng phòng", 409, "POST", "/classes/3/schedule", ad,
    slot({ ngayTrongTuan: 5, tietBatDau: 2, tietKetThuc: 4, diaDiem: "TC", phongHoc: "tc-101" }));
  const stu = await expect("Trùng lịch sinh viên", 409, "POST", "/classes/3/schedule", ad, slot({ ngayTrongTuan: 3, tietBatDau: 9, tietKetThuc: 10 }));
  check(stu.message.includes("sinh viên"), "Báo đúng lý do sinh viên", stu.message);
  await expect("Trùng trong cùng lớp", 409, "POST", "/classes/1/schedule", ad, slot({ ngayTrongTuan: 2, tietBatDau: 3, tietKetThuc: 4 }));
  await expect("Tiết kề nhau không trùng", 201, "POST", "/classes/3/schedule", ad, slot({ tietBatDau: 3, tietKetThuc: 4 }));

  console.log("--- Lịch nhiều tuần ---");
  const friday = (weeks: number[]) => slot({ ngayTrongTuan: 6, tuanHoc: weeks });
  const first = await expect("Tuần 1-3", 201, "POST", "/classes/3/schedule", ad, friday([3, 1, 2, 2]));
  check(String(first.data?.tuanHoc) === "1,2,3", "Tuần được sắp xếp và bỏ trùng", first.data?.tuanHoc);
  const second = await expect("Cùng phòng, khác tuần thì được", 201, "POST", "/classes/4/schedule", ad, friday([4, 5]));
  await expect("Giao nhau một tuần thì từ chối", 409, "PUT", `/schedules/${second.data.malichhoc}`, ad, { tuanHoc: [3, 4] });
  await expect("Mọi tuần đụng lịch theo tuần", 409, "PUT", `/schedules/${second.data.malichhoc}`, ad, { tuanHoc: [] });
  await expect("Sửa một phần, không tự trùng với chính nó", 200, "PUT", `/schedule/${second.data.malichhoc}`, ad, { phongHoc: "D9-102" });

  console.log("--- Vào lớp ---");
  const wed = await expect("Thêm buổi lớp 4 vào thứ 4", 201, "POST", "/classes/4/schedule", ad,
    slot({ ngayTrongTuan: 4, tietBatDau: 5, tietKetThuc: 6, phongHoc: "D9-201" }));
  const join = await expect("Không thêm được SV vào lớp trùng lịch", 409, "POST", "/classes/4/students/20210001", ad);
  check(join.message.includes("Trùng lịch"), "Báo lý do trùng lịch", join.message);
  await expect("Xóa buổi gây trùng", 200, "DELETE", `/schedules/${wed.data.malichhoc}`, ad);
  await expect("Xóa buổi không tồn tại", 404, "DELETE", `/schedules/${wed.data.malichhoc}`, ad);

  console.log("--- Sinh viên tự nhập lịch ---");
  const sv2 = await login("sv_20210002", "123456");
  const sunday = (over: object = {}) => slot({ ngayTrongTuan: 8, phongHoc: "D9-301", ...over });
  const course = (mahp: string, over: object = {}) => ({ mahp, ten: "Môn tự thêm", hocKy: "20261", trongsoQt: 0.4, ...over });
  const daysOf = async (malh: number) =>
    (await call("GET", "/students/me/schedule", sv)).data.filter((s: any) => s.malh === malh)
      .map((s: any) => `${s.ngayTrongTuan}:${s.tietBatDau}-${s.tietKetThuc}`).join();
  const clashing = await expect("Lịch trùng môn khác của mình bị từ chối", 409, "POST", "/students/me/classes", sv,
    course("ZZ1001", { lichHoc: [slot({ ngayTrongTuan: 2 })] }));
  check(clashing.message.includes("Trùng lịch"), "Báo rõ trùng lịch với lớp nào", clashing.message);
  const list = (await call("GET", "/students/me/classes", sv)).data;
  check(!list.some((c: any) => c.mahp === "ZZ1001"), "Bị từ chối thì không để lại môn dở dang");
  await expect("Hai buổi của cùng môn đè nhau bị từ chối", 400, "POST", "/students/me/classes", sv,
    course("ZZ1001", { lichHoc: [sunday(), sunday({ tietBatDau: 2 })] }));
  await expect("lichHoc sai kiểu bị từ chối", 400, "POST", "/students/me/classes", sv, course("ZZ1001", { lichHoc: "thứ 2" }));
  const own = await expect("Thêm môn kèm hai buổi học", 201, "POST", "/students/me/classes", sv,
    course("ZZ1001", { lichHoc: [sunday(), sunday({ tietBatDau: 5, tietKetThuc: 6 })] }));
  check((await daysOf(own.data.malh)) === "8:1-2,8:5-6", "Hai buổi hiện trong thời khóa biểu", await daysOf(own.data.malh));
  const twin = await expect("Bạn khác tự thêm cùng giờ, cùng phòng vẫn được", 201, "POST", "/students/me/classes", sv2,
    course("ZZ1001", { lichHoc: [sunday()] }));
  await expect("Không sửa được lịch môn của bạn khác", 403, "PUT", `/students/me/classes/${twin.data.malh}`, sv, { lichHoc: [] });
  await expect("Không sửa được lịch lớp có sinh viên khác", 403, "PUT", "/students/me/classes/1", sv, { lichHoc: [] });
  await expect("Sửa môn mà không gửi lịch", 200, "PUT", `/students/me/classes/${own.data.malh}`, sv, { trongsoQt: 0.5 });
  check((await daysOf(own.data.malh)) === "8:1-2,8:5-6", "Lịch cũ được giữ nguyên");
  await expect("Đổi giờ chồng lên giờ cũ của chính môn đó", 200, "PUT", `/students/me/classes/${own.data.malh}`, sv,
    { lichHoc: [sunday({ tietBatDau: 2, tietKetThuc: 3 })] });
  check((await daysOf(own.data.malh)) === "8:2-3", "Lịch mới thay lịch cũ", await daysOf(own.data.malh));
  const other = await expect("Thêm môn ở học kỳ khác, cùng giờ", 201, "POST", "/students/me/classes", sv,
    course("ZZ1002", { hocKy: "20253", lichHoc: [sunday()] }));
  await expect("Chuyển sang học kỳ bị trùng lịch thì từ chối", 409, "PUT", `/students/me/classes/${other.data.malh}`, sv, { hocKy: "20261" });
  await expect("Gửi lịch rỗng để xóa lịch", 200, "PUT", `/students/me/classes/${own.data.malh}`, sv, { lichHoc: [] });
  check((await daysOf(own.data.malh)) === "", "Lịch đã được xóa");
  await expect("Hết trùng thì chuyển học kỳ được", 200, "PUT", `/students/me/classes/${other.data.malh}`, sv, { hocKy: "20261" });

  console.log("--- Học kỳ ---");
  await expect("SV không sửa được học kỳ", 403, "PUT", "/semesters/20261", sv, {});
  await expect("Ngày bắt đầu phải là Thứ Hai", 400, "PUT", "/semesters/20261", ad, { ngayBatDau: "2026-09-08", soTuan: 20 });
  await expect("Ngày không tồn tại", 400, "PUT", "/semesters/20261", ad, { ngayBatDau: "2026-02-30", soTuan: 20 });
  await expect("Không giảm số tuần dưới tuần đã dùng", 409, "PUT", "/semesters/20261", ad, { ngayBatDau: "2026-09-07", soTuan: 4 });
  await expect("Lưu học kỳ mới", 200, "PUT", "/semesters/20262", ad, { ngayBatDau: "2027-02-08", soTuan: 18 });
  const semesters = await call("GET", "/semesters", sv);
  check(semesters.data.map((s: any) => s.hocKy).join() === "20261,20262", "Mọi người đăng nhập đọc được học kỳ");

  server.close();
  console.log(failed ? `❌ ${failed} lỗi` : "Tất cả kiểm thử thời khóa biểu đạt");
  process.exit(failed ? 1 : 0);
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
