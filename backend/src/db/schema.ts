import {
  pgTable,
  serial,
  bigint,
  integer,
  varchar,
  text,
  decimal,
  numeric,
  timestamp,
  time,
  char,
  boolean,
  check,
  pgView,
  primaryKey,
  uniqueIndex,
  date,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

// =========================================================================
// 1. Module Tài Khoản & Auth
// =========================================================================

export const taiKhoan = pgTable("tai_khoan", {
  matk: serial("matk").primaryKey(),
  username: varchar("username", { length: 255 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  role: char("role", { length: 2 }).notNull().default("SV"), // SV, AD
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  deletedAt: timestamp("deleted_at"),
  deletedBy: integer("deleted_by"),
});

export const refreshTokens = pgTable("refresh_tokens", {
  id: serial("id").primaryKey(),
  matk: integer("matk").notNull().references(() => taiKhoan.matk, { onDelete: "cascade" }),
  tokenHash: varchar("token_hash", { length: 255 }).notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  revokedAt: timestamp("revoked_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  userAgent: varchar("user_agent", { length: 255 }),
  ipAddress: varchar("ip_address", { length: 45 }),
});

export const taiKhoanRelations = relations(taiKhoan, ({ one, many }) => ({
  refreshTokens: many(refreshTokens),
  sinhVien: one(sinhVien, {
    fields: [taiKhoan.matk],
    references: [sinhVien.matk],
  }),
  giangVien: one(giangVien, {
    fields: [taiKhoan.matk],
    references: [giangVien.matk],
  }),
}));

export const refreshTokensRelations = relations(refreshTokens, ({ one }) => ({
  taiKhoan: one(taiKhoan, {
    fields: [refreshTokens.matk],
    references: [taiKhoan.matk],
  }),
}));

// =========================================================================
// 2. Module Sinh Viên
// =========================================================================

export const sinhVien = pgTable("sinh_vien", {
  masv: integer("masv").primaryKey(), // MSSV (ví dụ: 20210001)
  matk: integer("matk").notNull().unique().references(() => taiKhoan.matk, { onDelete: "cascade" }),
  hoten: varchar("hoten", { length: 255 }).notNull(),
  ngaySinh: date("ngay_sinh", { mode: "string" }),
  gioiTinh: varchar("gioi_tinh", { length: 15 }).default("Nam"), // Đồng bộ varchar(15) theo Phase 1.1
  email: varchar("email", { length: 255 }),
  chuong_trinh: varchar("chuong_trinh", { length: 255 }).default("Chuẩn"),
  truong: varchar("truong", { length: 255 }).default("Trường CNTT & TT"),
  lop: varchar("lop", { length: 255 }).default("Việt Nhật 01"),
  khoa: integer("khoa").default(66), // K66
  trangThai: varchar("trang_thai", { length: 255 }).default("Học"),
  cpa: decimal("cpa", { precision: 4, scale: 2 }).default("0.00"), // decimal(4,2) chống tràn số
  deletedAt: timestamp("deleted_at"),
});

// Vai trò giảng viên đã bỏ: giang_vien và gv_lh không còn được đọc/ghi. Giữ khai báo để
// drizzle không sinh migration xóa bảng (mất dữ liệu cũ).
export const giangVien = pgTable("giang_vien", {
  magv: integer("magv").primaryKey(), // Mã GV (ví dụ: 82)
  matk: integer("matk").notNull().unique().references(() => taiKhoan.matk, { onDelete: "cascade" }),
  hoten: varchar("hoten", { length: 255 }).notNull(),
  gioiTinh: varchar("gioi_tinh", { length: 15 }).default("Nữ"),
  email: varchar("email", { length: 255 }),
  truong: varchar("truong", { length: 255 }).default("Bộ môn Công nghệ Phần mềm"),
  deletedAt: timestamp("deleted_at"),
});

// =========================================================================
// 3. Module Học Phần & Lớp Học
// =========================================================================

export const hocPhan = pgTable("hoc_phan", {
  mahp: char("mahp", { length: 10 }).primaryKey(), // ví dụ: IT3040
  ten: varchar("ten", { length: 255 }).notNull(),
  truong: varchar("truong", { length: 255 }),
  batBuoc: boolean("bat_buoc").default(false),
  tinChiDaoTao: integer("tin_chi_dao_tao").default(3),
  tinChiHocPhi: integer("tin_chi_hoc_phi").default(3),
  phanBo: char("phan_bo", { length: 15 }), // ví dụ: "3(2-1-0-6)"
  noiDung: text("noidung"),
  deletedAt: timestamp("deleted_at"),
  deletedBy: integer("deleted_by"),
});

export const lopHoc = pgTable("lop_hoc", {
  malh: serial("malh").primaryKey(),
  mahp: char("mahp", { length: 10 }).notNull().references(() => hocPhan.mahp),
  malop: char("malop", { length: 6 }).notNull(), // mã lớp mở trên TKB: ví dụ "145678"
  hocKy: char("hoc_ky", { length: 5 }).notNull().default("20261"),
  hocKyPhu: char("hoc_ky_phu", { length: 2 }).default("AB"),
  malhLt: integer("malh_lt"), // Nullable theo Guardrail 3 / Phase 1.1 cho lớp lý thuyết độc lập
  loai: char("loai", { length: 10 }).default("LT+BT"), // LT, BT, LT+BT, TN, DA
  trongsoQt: decimal("trongso_qt", { precision: 3, scale: 2 }).notNull().default("0.40"), // Guardrail 3
  hinhthucGiangday: char("hinhthuc_giangday", { length: 15 }).default("Offline"),
  deletedAt: timestamp("deleted_at"),
  deletedBy: integer("deleted_by"),
});

// Quan hệ phân công & đăng ký lớp
export const svLh = pgTable(
  "sv_lh",
  {
    masv: integer("masv").notNull().references(() => sinhVien.masv, { onDelete: "cascade" }),
    malh: integer("malh").notNull().references(() => lopHoc.malh, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.masv, t.malh] })]
);

export const gvLh = pgTable(
  "gv_lh",
  {
    magv: integer("magv").notNull().references(() => giangVien.magv, { onDelete: "cascade" }),
    malh: integer("malh").notNull().references(() => lopHoc.malh, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.magv, t.malh] })]
);

export const teacherAssistant = pgTable(
  "teacher_assistant",
  {
    masv: integer("masv").notNull().references(() => sinhVien.masv, { onDelete: "cascade" }),
    malh: integer("malh").notNull().references(() => lopHoc.malh, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.masv, t.malh] })]
);

// Bảng đăng ký lớp học (Phase 1.1)
export const dangKyLop = pgTable("dang_ky_lop", {
  madk: serial("madk").primaryKey(),
  masv: integer("masv").notNull().references(() => sinhVien.masv, { onDelete: "restrict" }),
  malh: integer("malh").notNull().references(() => lopHoc.malh, { onDelete: "restrict" }),
  ngayDangKy: timestamp("ngay_dang_ky").defaultNow(),
  trangThai: varchar("trang_thai", { length: 50 }).default("DangHoc"), // DangHoc, DaHuy, RutHocPhan
});

// =========================================================================
// 4. Module Lịch Học & Tiết Học
// =========================================================================

// Mốc ngày của học kỳ: ngayBatDau là Thứ Hai của tuần 1 (giờ Việt Nam)
export const kyHoc = pgTable("hoc_ky", {
  hocKy: char("hoc_ky", { length: 5 }).primaryKey(),
  ngayBatDau: date("ngay_bat_dau", { mode: "string" }).notNull(),
  soTuan: integer("so_tuan").notNull().default(20),
});

export const tietHoc = pgTable("tiet_hoc", {
  tietHocSo: integer("tiet_hoc_so").primaryKey(), // 1, 2, ..., 12
  startTime: time("start_time").notNull(),
  endTime: time("end_time").notNull(),
});

export const lichHoc = pgTable("lich_hoc", {
  malichhoc: serial("malichhoc").primaryKey(),
  malh: integer("malh").notNull().references(() => lopHoc.malh, { onDelete: "restrict" }),
  ngayTrongTuan: integer("ngay_trong_tuan").notNull(), // 2 (Thứ 2) -> 8 (Chủ nhật)
  tietBatDau: integer("tiet_bat_dau").notNull().references(() => tietHoc.tietHocSo),
  tietKetThuc: integer("tiet_ket_thuc").notNull().references(() => tietHoc.tietHocSo),
  diaDiem: varchar("dia_diem", { length: 20 }).notNull(), // vd: "D3-5", "B1"
  phongHoc: varchar("phong_hoc", { length: 50 }),
});

export const tuanHoc = pgTable(
  "tuan_hoc",
  {
    math: serial("math").primaryKey(),
    malichhoc: integer("malichhoc").notNull().references(() => lichHoc.malichhoc, { onDelete: "restrict" }),
    tuanSo: integer("tuan_so").notNull(),
  },
  (t) => [uniqueIndex("idx_tuan_hoc_malichhoc_tuan").on(t.malichhoc, t.tuanSo)]
);

// =========================================================================
// 5. Module Điểm Số
// =========================================================================

export const diem = pgTable(
  "diem",
  {
    madiem: serial("madiem").primaryKey(),
    masv: integer("masv").notNull().references(() => sinhVien.masv, { onDelete: "restrict" }),
    malh: integer("malh").notNull().references(() => lopHoc.malh, { onDelete: "restrict" }),
    diemQt: decimal("diem_qt", { precision: 4, scale: 2 }), // Quá trình (hệ 10)
    diemCk: decimal("diem_ck", { precision: 4, scale: 2 }), // Cuối kỳ (hệ 10)
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("idx_diem_masv_malh").on(t.masv, t.malh),
    // Migration 0011 (NOT VALID: không xét dữ liệu cũ)
    check(
      "ck_diem_buoc_nua",
      sql`(${t.diemQt} IS NULL OR (${t.diemQt} BETWEEN 0 AND 10 AND MOD(${t.diemQt} * 2, 1) = 0)) AND (${t.diemCk} IS NULL OR (${t.diemCk} BETWEEN 0 AND 10 AND MOD(${t.diemCk} * 2, 1) = 0))`,
    ),
  ]
);

// =========================================================================
// 6. Module Bài Tập, Chia Nhóm & Nhắc Nhở Thông Báo
// =========================================================================

export const baiTap = pgTable("bai_tap", {
  mabt: serial("mabt").primaryKey(),
  malh: integer("malh").notNull().references(() => lopHoc.malh, { onDelete: "restrict" }),
  loai: varchar("loai", { length: 255 }).default("Bài tập lớn"),
  noiDung: text("noi_dung"),
  deadline: timestamp("deadline", { withTimezone: true }),
  nguoiTao: integer("nguoi_tao").references(() => taiKhoan.matk, { onDelete: "set null" }),
  mucDoUuTienMacDinh: varchar("muc_do_uu_tien_mac_dinh", { length: 20 }).notNull().default("medium"),
  soGioDuKienMacDinh: numeric("so_gio_du_kien_mac_dinh", { precision: 5, scale: 2 }).notNull().default("3.00"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const baiTapSinhVien = pgTable(
  "bai_tap_sinh_vien",
  {
    mabt: integer("mabt").notNull().references(() => baiTap.mabt, { onDelete: "cascade" }),
    masv: integer("masv").notNull().references(() => sinhVien.masv, { onDelete: "cascade" }),
    trangThai: varchar("trang_thai", { length: 20 }).notNull().default("pending"), // pending, in_progress, completed
    mucDoUuTien: varchar("muc_do_uu_tien", { length: 20 }).notNull().default("medium"), // low, medium, high
    soGioDuKien: numeric("so_gio_du_kien", { precision: 5, scale: 2 }).notNull().default("3.00"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.mabt, t.masv] })]
);

export const nhom = pgTable("nhom", {
  manhom: serial("manhom").primaryKey(),
  mabt: integer("mabt").notNull().references(() => baiTap.mabt, { onDelete: "cascade" }),
  deTai: text("de_tai"),
  nguoiTao: integer("nguoi_tao").references(() => taiKhoan.matk, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const nhomSv = pgTable(
  "nhom_sv",
  {
    manhom: integer("manhom").notNull().references(() => nhom.manhom, { onDelete: "cascade" }),
    masv: integer("masv").notNull().references(() => sinhVien.masv, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.manhom, t.masv] })]
);

export const cauHinhNhacNho = pgTable("cau_hinh_nhac_nho", {
  matk: integer("matk").primaryKey().references(() => taiKhoan.matk, { onDelete: "cascade" }),
  batNhacNho: boolean("bat_nhac_nho").notNull().default(true),
  mocNhacGio: integer("moc_nhac_gio").array().notNull().default([72, 24, 3]),
  nhacQuaHan: boolean("nhac_qua_han").notNull().default(true),
  nhacHoatDong: boolean("nhac_hoat_dong").notNull().default(true),
  timezone: varchar("timezone", { length: 64 }).notNull().default("Asia/Ho_Chi_Minh"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const thongBao = pgTable(
  "thong_bao",
  {
    matb: serial("matb").primaryKey(),
    matk: integer("matk").notNull().references(() => taiKhoan.matk, { onDelete: "cascade" }),
    loai: varchar("loai", { length: 30 }).notNull(), // deadline_upcoming, deadline_overdue, activity_upcoming
    tieuDe: varchar("tieu_de", { length: 255 }).notNull(),
    noiDung: text("noi_dung").notNull().default(""),
    mabt: integer("mabt").references(() => baiTap.mabt, { onDelete: "set null" }),
    mahd: varchar("mahd", { length: 20 }).references(() => hoatDong.mahd, { onDelete: "set null" }),
    dedupeKey: varchar("dedupe_key", { length: 160 }).notNull(),
    daDoc: boolean("da_doc").notNull().default(false),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("idx_thong_bao_matk_dedupe").on(t.matk, t.dedupeKey)]
);

// =========================================================================
// 6b. Module Hoạt Động Ngoại Khóa & Điểm Rèn Luyện
// =========================================================================

export const hoatDong = pgTable("hoat_dong", {
  mahd: varchar("mahd", { length: 20 }).primaryKey(),
  ten: varchar("ten", { length: 255 }).notNull(),
  donViToChuc: varchar("don_vi_to_chuc", { length: 255 }).notNull(),
  phanLoai: varchar("phan_loai", { length: 20 }).notNull(), // academic, volunteer, career, sports_arts, community
  ngay: date("ngay").notNull(),
  thoiGian: varchar("thoi_gian", { length: 50 }).notNull(),
  diaDiem: varchar("dia_diem", { length: 255 }).notNull(),
  soLuongToiDa: integer("so_luong_toi_da"),
  soLuongDangKy: integer("so_luong_dang_ky").notNull().default(0),
  moTa: text("mo_ta").notNull().default(""),
  hinhAnh: varchar("hinh_anh", { length: 500 }),
  tags: text("tags").array(),
  nguoiPhuTrach: integer("nguoi_phu_trach"),
  deletedAt: timestamp("deleted_at"),
});

// ma_tieu_chi trỏ tới khung tiêu chí trong src/data/drlCriteria.ts (không phải bảng)
export const hoatDongTieuChi = pgTable(
  "hoat_dong_tieu_chi",
  {
    mahd: varchar("mahd", { length: 20 }).notNull().references(() => hoatDong.mahd, { onDelete: "cascade" }),
    maTieuChi: integer("ma_tieu_chi").notNull(),
  },
  (t) => [primaryKey({ columns: [t.mahd, t.maTieuChi] })]
);

export const thamGiaHoatDong = pgTable(
  "tham_gia_hoat_dong",
  {
    mahd: varchar("mahd", { length: 20 }).notNull().references(() => hoatDong.mahd, { onDelete: "cascade" }),
    masv: integer("masv").notNull().references(() => sinhVien.masv, { onDelete: "cascade" }),
    trangThai: varchar("trang_thai", { length: 20 }).notNull().default("DangKy"), // DangKy, DaThamGia
    ngayDangKy: timestamp("ngay_dang_ky").defaultNow().notNull(),
    ngayXacNhan: timestamp("ngay_xac_nhan"),
    nguoiXacNhan: integer("nguoi_xac_nhan"), // matk người xác nhận
  },
  (t) => [primaryKey({ columns: [t.mahd, t.masv] })]
);

// Tài liệu học tập cá nhân (FR-02)
export const thuMuc = pgTable("thu_muc", {
  matm: serial("matm").primaryKey(),
  matk: integer("matk").notNull().references(() => taiKhoan.matk, { onDelete: "cascade" }),
  ten: varchar("ten", { length: 100 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const taiLieu = pgTable("tai_lieu", {
  matl: serial("matl").primaryKey(),
  matk: integer("matk").notNull().references(() => taiKhoan.matk, { onDelete: "cascade" }),
  ten: varchar("ten", { length: 255 }).notNull(),
  moTa: text("mo_ta").notNull().default(""),
  malh: integer("malh").references(() => lopHoc.malh, { onDelete: "set null" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  deletedAt: timestamp("deleted_at"),
  matm: integer("matm").references(() => thuMuc.matm, { onDelete: "set null" }),
  /** Có giá trị khi tài liệu là một liên kết (không có phiên bản tệp). */
  lienKet: varchar("lien_ket", { length: 2048 }),
});

export const taiLieuPhienBan = pgTable("tai_lieu_phien_ban", {
  mapb: serial("mapb").primaryKey(),
  matl: integer("matl").notNull().references(() => taiLieu.matl, { onDelete: "cascade" }),
  soPhienBan: integer("so_phien_ban").notNull(),
  tenFile: varchar("ten_file", { length: 255 }).notNull(),
  mime: varchar("mime", { length: 100 }).notNull(),
  kichThuoc: integer("kich_thuoc").notNull(),
  storageKey: varchar("storage_key", { length: 255 }).notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// =========================================================================
// 7. Supabase Real-Data Tables (Legacy & Full-TKB support)
// =========================================================================

export const courses = pgTable("courses", {
  id: varchar("id", { length: 50 }).primaryKey(),
  nameVi: text("name_vi").notNull(),
  nameEn: text("name_en"),
  creditCode: varchar("credit_code", { length: 50 }),
  courseUnits: numeric("course_units", { precision: 4, scale: 1 }),
  theoryHours: numeric("theory_hours", { precision: 4, scale: 1 }),
  exerciseHours: numeric("exercise_hours", { precision: 4, scale: 1 }),
  labHours: numeric("lab_hours", { precision: 4, scale: 1 }),
  selfStudyHours: numeric("self_study_hours", { precision: 4, scale: 1 }),
  tuitionUnits: numeric("tuition_units", { precision: 4, scale: 1 }),
  examFactor: numeric("exam_factor", { precision: 4, scale: 2 }),
  isOffered20261: boolean("is_offered_20261").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const classes = pgTable("classes", {
  classCode: varchar("class_code", { length: 50 }).primaryKey(),
  semester: varchar("semester", { length: 20 }).notNull(),
  courseId: varchar("course_id", { length: 50 }).notNull().references(() => courses.id),
  pairedClassCode: varchar("paired_class_code", { length: 50 }),
  departmentCode: varchar("department_code", { length: 50 }).notNull(),
  classType: varchar("class_type", { length: 20 }).notNull(),
  openBatch: varchar("open_batch", { length: 20 }),
  programCode: varchar("program_code", { length: 50 }),
  status: varchar("status", { length: 50 }).notNull(),
  maxStudents: integer("max_students").notNull().default(0),
  registeredStudents: integer("registered_students").default(0),
  needsExperiment: boolean("needs_experiment").notNull().default(false),
  teachingType: varchar("teaching_type", { length: 50 }),
  notes: text("notes"),
  warningNote: text("warning_note"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const classSchedules = pgTable("class_schedules", {
  id: bigint("id", { mode: "number" }).primaryKey(),
  classCode: varchar("class_code", { length: 50 }).notNull().references(() => classes.classCode),
  sessionNumber: integer("session_number"),
  dayOfWeek: integer("day_of_week"),
  dayNameVi: varchar("day_name_vi", { length: 20 }),
  startTime: time("start_time"),
  endTime: time("end_time"),
  timeRange: varchar("time_range", { length: 50 }),
  startPeriod: varchar("start_period", { length: 10 }),
  endPeriod: varchar("end_period", { length: 10 }),
  shift: varchar("shift", { length: 20 }),
  room: varchar("room", { length: 50 }),
  weeksRaw: varchar("weeks_raw", { length: 255 }),
  weeksArray: integer("weeks_array").array(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const viewTkbFull = pgView("view_tkb_full", {
  semester: varchar("semester"),
  departmentCode: varchar("department_code"),
  classCode: varchar("class_code"),
  pairedClassCode: varchar("paired_class_code"),
  courseId: varchar("course_id"),
  courseNameVi: text("course_name_vi"),
  courseNameEn: text("course_name_en"),
  creditCode: varchar("credit_code"),
  courseUnits: numeric("course_units"),
  tuitionUnits: numeric("tuition_units"),
  examFactor: numeric("exam_factor"),
  classType: varchar("class_type"),
  openBatch: varchar("open_batch"),
  programCode: varchar("program_code"),
  classStatus: varchar("class_status"),
  registeredStudents: integer("registered_students"),
  maxStudents: integer("max_students"),
  needsExperiment: boolean("needs_experiment"),
  teachingType: varchar("teaching_type"),
  classNotes: text("class_notes"),
  warningNote: text("warning_note"),
  scheduleId: bigint("schedule_id", { mode: "number" }),
  sessionNumber: integer("session_number"),
  dayOfWeek: integer("day_of_week"),
  dayNameVi: varchar("day_name_vi"),
  timeRange: varchar("time_range"),
  startTime: time("start_time"),
  endTime: time("end_time"),
  startPeriod: varchar("start_period"),
  endPeriod: varchar("end_period"),
  shift: varchar("shift"),
  room: varchar("room"),
  weeksRaw: varchar("weeks_raw"),
  weeksArray: integer("weeks_array").array(),
}).existing();
