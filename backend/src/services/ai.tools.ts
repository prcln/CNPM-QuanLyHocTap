import { activityService } from "./activity.service.js";
import { assignmentService } from "./assignment.service.js";
import { gradeService } from "./grade.service.js";
import { lecturerService } from "./lecturer.service.js";
import { scheduleService } from "./schedule.service.js";
import { studentService } from "./student.service.js";
import type { JwtUserPayload } from "../types/auth.types.js";
import type { ToolDefinition } from "./deepseek.client.js";

/**
 * Các tool chỉ đọc mà model được phép gọi. Danh tính luôn lấy từ access token đã xác thực:
 * không tool nào nhận MSSV / mã tài khoản làm tham số, nên model không thể xem dữ liệu người khác.
 */
interface AiTool {
  description: string;
  roles: string[];
  run: (user: JwtUserPayload) => Promise<unknown>;
}

const MAX_ITEMS = 60;
const MAX_TEXT = 300;
const MAX_RESULT_CHARS = 20_000;

// Khớp bảng tiet_hoc trong db/seed.ts và frontend/src/lib/dashboard.ts
const PERIOD_START = ["06:45", "07:30", "08:25", "09:20", "10:15", "11:00", "12:30", "13:15", "14:10", "15:05", "16:00", "16:45"];
const PERIOD_END = ["07:30", "08:15", "09:10", "10:05", "11:00", "11:45", "13:15", "14:00", "14:55", "15:50", "16:45", "17:30"];

const TIME_ZONE = "Asia/Ho_Chi_Minh";

export const weekdayName = (day: number) => (day === 8 ? "Chủ nhật" : `Thứ ${day}`);

const clip = (text?: string | null) => {
  if (!text) return null;
  return text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}…` : text;
};

const formatDateTime = (value: Date) =>
  value.toLocaleString("vi-VN", {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

async function requireStudent(user: JwtUserPayload) {
  const profile = await studentService.getMe(user.matk);
  if (!profile) throw new Error("Không tìm thấy hồ sơ sinh viên");
  return profile;
}

async function requireLecturer(user: JwtUserPayload) {
  const profile = await lecturerService.getMe(user.matk);
  if (!profile) throw new Error("Không tìm thấy hồ sơ giảng viên");
  return profile;
}

async function getSchedule(user: JwtUserPayload) {
  let rows;
  let semesterOf = new Map<number, string>();
  if (user.role === "SV") {
    const { masv } = await requireStudent(user);
    const [schedule, classes] = await Promise.all([
      scheduleService.getStudentSchedule(masv),
      studentService.getMyClasses(masv),
    ]);
    rows = schedule;
    semesterOf = new Map(classes.map((c) => [c.malh, c.hocKy]));
  } else {
    const { magv } = await requireLecturer(user);
    rows = await scheduleService.getLecturerSchedule(magv);
  }

  return [...rows]
    .sort((a, b) => a.ngayTrongTuan - b.ngayTrongTuan || a.tietBatDau - b.tietBatDau)
    .map((s) => ({
      hocPhan: s.tenHocPhan,
      maHocPhan: s.mahp,
      maLop: s.malop,
      hocKy: semesterOf.get(s.malh),
      thu: weekdayName(s.ngayTrongTuan),
      tiet: `${s.tietBatDau}-${s.tietKetThuc}`,
      gio: `${PERIOD_START[s.tietBatDau - 1] ?? "?"} - ${PERIOD_END[s.tietKetThuc - 1] ?? "?"}`,
      toaNha: s.diaDiem,
      phong: s.phongHoc,
    }));
}

async function getClasses(user: JwtUserPayload) {
  const { masv } = await requireStudent(user);
  return (await studentService.getMyClasses(masv)).map((c) => ({
    hocPhan: c.tenHocPhan,
    maHocPhan: c.mahp,
    maLop: c.malop,
    hocKy: c.hocKy,
    soTinChi: c.tinChi,
    giangVien: c.giangVien,
    hinhThuc: c.hinhthucGiangday,
    trongSoQuaTrinh: c.trongsoQt,
  }));
}

async function getAssignments(user: JwtUserPayload) {
  const { masv } = await requireStudent(user);
  const [classes, assignments] = await Promise.all([
    studentService.getMyClasses(masv),
    assignmentService.getAllAssignments(),
  ]);
  const mine = new Set(classes.map((c) => c.malh));
  const now = Date.now();

  return assignments
    .filter((a) => mine.has(Number(a.malh)))
    .map((a) => ({ item: a, due: a.deadline ? new Date(a.deadline) : null }))
    .sort((a, b) => (a.due?.getTime() ?? Infinity) - (b.due?.getTime() ?? Infinity))
    .map(({ item, due }) => ({
      tieuDe: clip(item.loai),
      noiDung: clip(item.noiDung),
      hocPhan: item.tenHocPhan,
      maLop: item.malop,
      hanNop: due ? formatDateTime(due) : "Chưa có hạn nộp",
      quaHan: due ? due.getTime() < now : false,
      trangThai: item.status === "completed" ? "Đã hoàn thành" : "Chưa hoàn thành",
    }));
}

async function getGrades(user: JwtUserPayload) {
  const { masv } = await requireStudent(user);
  const [grades, gpa] = await Promise.all([gradeService.getStudentGrades(masv), studentService.getGpa(masv)]);
  // Service coi điểm thiếu là 0; ở đây phải tách riêng để AI không báo nhầm là trượt
  const isComplete = (g: (typeof grades)[number]) => g.diemQt !== null && g.diemCk !== null;
  const missing = grades.filter((g) => !isComplete(g)).length;

  return {
    bangDiem: grades.map((g) => ({
      hocPhan: g.tenHocPhan,
      maHocPhan: g.mahp,
      hocKy: g.hocKy,
      soTinChi: g.tinChi,
      trongSoQuaTrinh: g.trongsoQt,
      diemQuaTrinh: g.diemQt ?? "Chưa có",
      diemCuoiKy: g.diemCk ?? "Chưa có",
      ...(isComplete(g)
        ? { diemHocPhan: g.diemHpSo, diemChu: g.diemChu, diemHe4: g.diemHp4 }
        : { diemHocPhan: "Chưa đủ điểm thành phần" }),
    })),
    tongKet:
      grades.length === 0
        ? "Chưa có điểm"
        : missing > 0
          ? `Chưa tính được điểm trung bình vì ${missing} học phần chưa đủ điểm`
          : { trungBinhHe10: gpa.gpa10, trungBinhHe4: gpa.gpa4, tongTinChi: gpa.totalCredits },
  };
}

async function getActivities(user: JwtUserPayload) {
  const { masv } = await requireStudent(user);
  const [activities, drl] = await Promise.all([
    activityService.getActivities(masv),
    activityService.getDrlSummary(masv),
  ]);
  return {
    luuY: "Chức năng ngoại khóa đang phát triển, dữ liệu chỉ mang tính minh họa",
    diemRenLuyen: { hienTai: drl.totalDrl, duKien: drl.projectedDrl },
    hoatDong: activities.map((a) => ({
      ten: clip(a.title),
      ngay: a.date,
      diemRenLuyen: a.drlPoints,
      trangThai: a.attended ? "Đã tham gia" : a.registered ? "Đã đăng ký" : "Chưa đăng ký",
    })),
  };
}

const TOOLS: Record<string, AiTool> = {
  get_my_schedule: {
    description: "Thời khóa biểu hằng tuần của người dùng: môn, thứ, tiết, giờ, phòng.",
    roles: ["SV", "GV"],
    run: getSchedule,
  },
  get_my_classes: {
    description: "Các lớp học phần sinh viên đang tham gia: tín chỉ, giảng viên, học kỳ.",
    roles: ["SV"],
    run: getClasses,
  },
  get_my_assignments: {
    description: "Bài tập và hạn nộp thuộc các lớp của sinh viên, sắp theo hạn gần nhất.",
    roles: ["SV"],
    run: getAssignments,
  },
  get_my_grades: {
    description: "Bảng điểm và điểm trung bình của sinh viên.",
    roles: ["SV"],
    run: getGrades,
  },
  get_my_activities: {
    description: "Hoạt động ngoại khóa và điểm rèn luyện của sinh viên.",
    roles: ["SV"],
    run: getActivities,
  },
};

export function toolsForRole(role: string): ToolDefinition[] {
  return Object.entries(TOOLS)
    .filter(([, tool]) => tool.roles.includes(role))
    .map(([name, tool]) => ({
      type: "function",
      function: { name, description: tool.description, parameters: { type: "object", properties: {} } },
    }));
}

/** Kết quả luôn là chuỗi JSON; lỗi được trả về cho model để nó nói rõ là không lấy được dữ liệu. */
export async function runTool(name: string, user: JwtUserPayload): Promise<string> {
  const tool = Object.hasOwn(TOOLS, name) ? TOOLS[name] : undefined;
  if (!tool || !tool.roles.includes(user.role)) {
    return JSON.stringify({ loi: "Chức năng không khả dụng với tài khoản này" });
  }
  try {
    const data = await tool.run(user);
    const total = Array.isArray(data) ? data.length : undefined;
    const result = JSON.stringify(
      total === undefined
        ? { duLieu: data }
        : { tongSo: total, duLieu: (data as unknown[]).slice(0, MAX_ITEMS), ...(total > MAX_ITEMS ? { daCatBot: true } : {}) }
    );
    if (result.length > MAX_RESULT_CHARS) {
      return JSON.stringify({ loi: "Dữ liệu quá lớn, hãy hướng dẫn người dùng xem trực tiếp trên website" });
    }
    return result;
  } catch (error) {
    console.error(`AI tool ${name} failed:`, error);
    return JSON.stringify({ loi: "Không lấy được dữ liệu từ hệ thống" });
  }
}
