// FR-03..FR-06, NFR-03: quy tắc tính điểm, SV-only phân quyền & audit, tự tạo/sửa lớp + trongso_qt, GPA/CPA và mô phỏng.
// Luôn chạy trên bộ nhớ tạm vì test tự dựng thêm lớp học.
process.env.DATABASE_URL = "postgresql://x:x@127.0.0.1:1/none";
process.env.DIRECT_URL = process.env.DATABASE_URL;
process.env.ALLOW_MEMORY_FALLBACK = "true";

import type { Server } from "http";
import {
  computeCourseGrade,
  countsTowardGpa,
  isValidScore,
  requiredFinalScore,
  summarize,
  evaluationSemester, isThesisCourse, processWeightError } from "./shared/grading.js";
import { COURSE_CASES, TRANSCRIPT, TRANSCRIPT_EXPECTED } from "./shared/grading.fixtures.js";

const PORT = 3095;
const base = `http://localhost:${PORT}/api/v1`;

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
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const pick = (source: any, keys: object) => Object.fromEntries(Object.keys(keys).map((k) => [k, source?.[k]]));

async function run() {
  // require để biến môi trường ở trên có hiệu lực trước khi db được khởi tạo
  const { default: app } = require("./app.js");
  const { generateAccessToken } = require("./utils/jwt.utils.js");
  const { academicMemory } = require("./repositories/academic.memory.js");
  // Mở circuit breaker một lần, nếu không mỗi truy vấn lại chờ kết nối thất bại
  await require("./db/index.js").isDbConnected();

  const tokenOf = (matk: number, username: string, role: string) => generateAccessToken({ matk, username, role });
  const AD = tokenOf(1, "admin", "AD");
  const SV = tokenOf(3, "sv_20210001", "SV");
  const SV2 = tokenOf(4, "sv_20210002", "SV");
  const masv = 20210001;

  async function call(method: string, path: string, token: string, body?: unknown) {
    const res = await fetch(base + path, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json: any = await res.json();
    return { status: res.status, data: json.data };
  }

  console.log("\n--- Quy tắc điểm học phần (biên 0/10, trọng số, làm tròn, thiếu điểm, liệt) ---");
  for (const [qt, ck, w, score10, letter, gpa4] of COURSE_CASES) {
    const g = computeCourseGrade(qt, ck, w);
    check(same([g.score10, g.letter, g.gpa4], [score10, letter, gpa4]), `QT ${qt} CK ${ck} w ${w} -> ${score10} ${letter}`, g);
  }
  check([0, 0.5, 10].every(isValidScore), "Chấp nhận 0, 0.5, 10");
  check(![-0.5, 10.5, 7.2, NaN, "8", null].some(isValidScore), "Từ chối ngoài khoảng, lẻ khác 0.5, không phải số");
  check(!countsTowardGpa("PE1010") && !countsTowardGpa("MIL1110") && !countsTowardGpa("FL1100"), "Loại PE, MIL, FL1 khỏi GPA/CPA");
  check(countsTowardGpa("IT3040") && countsTowardGpa("FL2100"), "Học phần chuyên ngành / ngoại ngữ không phải FL1 vẫn tính GPA");
  check(requiredFinalScore(8, "A", 0.4) === 9, "QT 8 cần CK 9 để đạt A");
  check(requiredFinalScore(2.5, "D", 0.4) === null, "QT liệt thì không thể qua môn");
  check(requiredFinalScore(5, "A+", 0.4) === null, "Mục tiêu ngoài tầm trả null");
  check(requiredFinalScore(10, "D", 0.4) === 3, "CK tối thiểu không thấp hơn ngưỡng liệt");

  console.log("\n--- Đồ án/khóa luận tốt nghiệp và trọng số theo quy chế (Điều 5, 13) ---");
  const thesis = "Đồ án tốt nghiệp";
  check(computeCourseGrade(4.5, 9, 0.5, thesis).letter === "F", "ĐATN: điểm thành phần 4.5 (< 5) là điểm liệt");
  check(computeCourseGrade(4.5, 9, 0.5, "Đồ án môn học").letter === "C+", "Đồ án môn học vẫn dùng ngưỡng < 3");
  check(computeCourseGrade(5, 5, 0.5, thesis).passed === false, "ĐATN đạt D+ vẫn chưa qua (phải từ C)");
  check(computeCourseGrade(5.5, 5.5, 0.5, thesis).passed === true, "ĐATN đạt C là qua");
  check(requiredFinalScore(5, "C", 0.5, thesis) === 6, "ĐATN: QT 5 cần CK 6 để đạt C");
  check(isThesisCourse("Khóa luận tốt nghiệp cử nhân") && !isThesisCourse("Thực tập tốt nghiệp"), "Nhận diện khóa luận, không nhầm thực tập tốt nghiệp");
  check([0.2, 0.3, 0.4, 0.5].every((w) => processWeightError(w, 3) === null), "Học phần 3 TC: QT 0.2-0.5 hợp lệ");
  check(processWeightError(0.6, 2) !== null && processWeightError(0.1, 3) !== null, "Học phần từ 2 TC: QT 0.6 hoặc 0.1 bị từ chối");
  check(processWeightError(0, 1) === null, "Học phần 1 TC được phép chỉ có điểm cuối kỳ");
  check(processWeightError(0.4, 6, thesis) !== null, "ĐATN phải có trọng số 0.5/0.5");

  console.log("\n--- GPA/CPA: học lại, kỳ hè, thiếu điểm ---");
  const attempts = TRANSCRIPT.map((r) => ({ ...r, grade: computeCourseGrade(r.diemQt, r.diemCk, r.trongsoQt) }));
  check(same(summarize(attempts), TRANSCRIPT_EXPECTED.cpa), "CPA từ bộ dữ liệu chung", summarize(attempts));
  for (const [semester, expected] of Object.entries(TRANSCRIPT_EXPECTED.gpa)) {
    const s = summarize(attempts.filter((a) => evaluationSemester(a.hocKy) === semester));
    check(same(pick(s, expected), expected), `GPA kỳ ${semester}`, s);
  }
  check(summarize([]).standing === null, "Chưa có điểm thì không xếp loại");

  const server: Server = await new Promise((resolve) => {
    const s = app.listen(PORT, () => resolve(s));
  });

  try {
    console.log("\n--- Phân quyền SV-only, gỡ bỏ API điểm & Audit timestamps ---");
    check((await call("GET", "/classes/1/grades", AD)).status === 404, "Đã gỡ API GET /classes/:malh/grades");
    check((await call("POST", "/classes/1/grades", AD, { masv, diemQt: 8 })).status === 404, "Đã gỡ API POST /classes/:malh/grades");
    check((await call("PUT", `/classes/1/grades/${masv}`, AD, { diemQt: 8 })).status === 404, "Đã gỡ API PUT /classes/:malh/grades/:masv");
    check((await call("DELETE", `/classes/1/grades/${masv}`, AD)).status === 404, "Đã gỡ API DELETE /classes/:malh/grades/:masv");
    check((await call("GET", `/students/${masv}/grades`, AD)).status === 404, "Đã gỡ API GET /students/:masv/grades");
    check((await call("GET", "/students/me/grades", AD)).status === 403, "AD không gọi được endpoint điểm của SV");
    check((await call("PUT", "/students/me/grades/1", AD, { diemQt: 9 })).status === 403, "AD không gọi được endpoint điểm của SV");
    check((await call("PUT", "/students/me/grades/4", SV, { diemQt: 8 })).status === 403, "SV không ghi điểm lớp mình không học");

    for (const body of [{ diemQt: 11 }, { diemQt: -1 }, { diemCk: 7.2 }, { diemCk: "8" }, {}]) {
      check((await call("PUT", "/students/me/grades/1", SV, body)).status === 400, `Từ chối ${JSON.stringify(body)}`);
    }

    const bySv = await call("PUT", "/students/me/grades/3", SV, { diemQt: 10, diemCk: 5, masv: 20210002 });
    check(
      bySv.status === 200 && bySv.data.masv === masv && bySv.data.diemHpSo === 6.5 && Boolean(bySv.data.updatedAt),
      "Ghi điểm bỏ qua masv giả mạo trong body, tính đúng trọng số lớp (0.3) và trả updatedAt",
      bySv.data,
    );
    const sv2Unchanged = await call("GET", "/students/me/grades", SV2);
    check(sv2Unchanged.data.every((g: any) => g.malh !== 3), "Điểm của sinh viên khác không bị ảnh hưởng");

    await new Promise((r) => setTimeout(r, 15));
    const partial = await call("PUT", "/students/me/grades/3", SV, { diemCk: null });
    check(
      partial.data.diemQt === 10 &&
        partial.data.diemCk === null &&
        partial.data.diemChu === "X" &&
        partial.data.createdAt === bySv.data.createdAt &&
        partial.data.updatedAt > bySv.data.updatedAt,
      "null xóa một đầu điểm, giữ createdAt và tăng updatedAt",
      partial.data,
    );
    check((await call("GET", "/students/me/grades/3", SV)).status === 200, "GET /students/me/grades/:malh lấy điểm một lớp");

    console.log("\n--- SV tự tạo và sửa lớp học phần kèm trongso_qt (FR-03) ---");
    const selfClass = await call("POST", "/students/me/classes", SV, {
      mahp: "IT4999",
      ten: "Chuyên đề phần mềm",
      tinChiDaoTao: 3,
      hocKy: "20262",
      trongsoQt: 0.25,
    });
    check(
      selfClass.status === 201 && selfClass.data.mahp === "IT4999" && selfClass.data.trongsoQt === "0.25",
      "SV tự mở và ghi danh lớp học phần với trongso_qt = 0.25",
      selfClass.data,
    );
    const selfMalh = selfClass.data.malh;
    const selfGrade1 = await call("POST", `/students/me/grades/${selfMalh}`, SV, { diemQt: 10, diemCk: 6 });
    check(selfGrade1.data.diemHpSo === 7 && selfGrade1.data.diemChu === "B", "Tính điểm theo trọng số 0.25 (10*0.25 + 6*0.75 = 7.0)");

    check((await call("PUT", `/students/me/classes/${selfMalh}`, SV2, { trongsoQt: 0.5 })).status === 403, "SV khác không sửa được lớp không học");
    const updatedClass = await call("PUT", `/students/me/classes/${selfMalh}`, SV, { trongsoQt: 0.5 });
    check(updatedClass.status === 200 && updatedClass.data.trongsoQt === "0.50", "SV cập nhật trongso_qt của lớp mình lên 0.50");
    const selfGrade2 = await call("GET", `/students/me/grades/${selfMalh}`, SV);
    check(selfGrade2.data.diemHpSo === 8 && selfGrade2.data.diemChu === "B+", "Đổi trongso_qt tự động cập nhật điểm HP sang 8.0 (B+)");

    check((await call("PUT", `/students/me/classes/${selfMalh}`, SV, { trongsoQt: 0.7 })).status === 400, "API từ chối trọng số QT 0.7 cho học phần 3 TC");
    const badWeight = await call("POST", "/students/me/classes", SV, { mahp: "IT4997", ten: "Môn sai trọng số", tinChiDaoTao: 3, hocKy: "20262", trongsoQt: 0.1 });
    check(badWeight.status === 400, "API từ chối tạo môn 3 TC với trọng số QT 0.1");
    const thesisClass = await call("POST", "/students/me/classes", SV, { mahp: "IT4996", ten: "Đồ án tốt nghiệp", tinChiDaoTao: 6, hocKy: "20262" });
    check(thesisClass.status === 201 && thesisClass.data.trongsoQt === "0.50", "ĐATN mặc định trọng số 0.5", thesisClass.data);
    const thesisGrade = await call("POST", `/students/me/grades/${thesisClass.data.malh}`, SV, { diemQt: 4.5, diemCk: 9 });
    check(thesisGrade.data.diemChu === "F", "API tính ĐATN có điểm thành phần 4.5 là F", thesisGrade.data);
    await call("DELETE", `/students/me/grades/${thesisClass.data.malh}`, SV);

    console.log("\n--- Xóa điểm: không còn dữ liệu mẫu thế chỗ ---");
    for (const malh of [1, 2, 3, selfMalh]) await call("DELETE", `/students/me/grades/${malh}`, SV);
    check((await call("DELETE", "/students/me/grades/1", SV)).status === 404, "Xóa điểm không tồn tại trả 404");
    check(same((await call("GET", "/students/me/grades", SV)).data, []), "Bảng điểm trống là trống");
    const empty = (await call("GET", "/students/me/cpa", SV)).data;
    check(empty.cpa === 0 && empty.totalCredits === 0 && empty.standing === null, "CPA rỗng", empty);

    console.log("\n--- API cho cùng kết quả với bộ dữ liệu chung ---");
    for (const [i, r] of TRANSCRIPT.entries()) {
      const malh = 100 + i;
      academicMemory.classes.push({
        malh, mahp: r.mahp, malop: String(200000 + i), hocKy: r.hocKy,
        trongsoQt: r.trongsoQt.toFixed(2), tinChi: r.credits, tenHocPhan: r.mahp,
      });
      academicMemory.svLh.push({ malh, masv });
      await call("PUT", `/students/me/grades/${malh}`, SV, { diemQt: r.diemQt, diemCk: r.diemCk });
    }
    const cpa = (await call("GET", "/students/me/cpa", SV)).data;
    const e = TRANSCRIPT_EXPECTED.cpa;
    check(
      same(
        [cpa.cpa, cpa.gpa10, cpa.totalCredits, cpa.totalAccumulatedCredits, cpa.failedCredits, cpa.standing],
        [e.gpa4, e.gpa10, e.totalCredits, e.passedCredits, e.failedCredits, e.standing],
      ),
      "GET /me/cpa",
      cpa,
    );
    for (const [semester, expected] of Object.entries(TRANSCRIPT_EXPECTED.gpa)) {
      const gpa = (await call("GET", `/students/me/gpa?semester=${semester}`, SV)).data;
      check(same(pick(gpa, expected), expected), `GET /me/gpa?semester=${semester}`, gpa);
    }
    const latest = (await call("GET", "/students/me/gpa", SV)).data;
    check(latest.semester === "20261" && latest.semesters.length === 3, "Mặc định là kỳ gần nhất có điểm", latest);
    check((await call("GET", "/students/me/gpa?semester=abc", SV)).status === 400, "semester sai định dạng");

    console.log("\n--- FR-06: mô phỏng không ghi đè ---");
    const before = (await call("GET", "/students/me/grades", SV)).data;
    const sim = await call("POST", "/students/me/grades/simulate", SV, {
      hypotheticalGrades: [{ malh: 104, diemCk: 9 }], // IT3100 đang thiếu CK
    });
    // 9 * 0,3 + 9 * 0,7 = 9,0 => A (4 TC): (16,5 + 16) / 12
    check(sim.data.persisted === false && sim.data.cpa.simulated4 === 2.71, "CPA giả định", sim.data.cpa);
    check(sim.data.cpa.actual4 === e.gpa4, "CPA thật giữ nguyên trong kết quả mô phỏng");
    check(same((await call("GET", "/students/me/grades", SV)).data, before), "Bảng điểm thật không đổi");
    check(
      (await call("POST", "/students/me/grades/simulate", SV, { hypotheticalGrades: [{ malh: 104, diemCk: 12 }] })).status === 400,
      "Từ chối điểm giả định ngoài 0..10",
    );
  } finally {
    server.close();
  }

  console.log(`\nKết quả: ${passed} đạt, ${failed} lỗi`);
  process.exit(failed ? 1 : 0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
