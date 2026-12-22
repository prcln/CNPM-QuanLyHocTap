import { eq, and, isNull, count, ilike, or, SQL } from "drizzle-orm";
import { client, db, isDbConnected } from "../db/index.js";
import { sinhVien, svLh, dangKyLop } from "../db/schema.js";
import { academicMemory } from "./academic.memory.js";
import { classRepository } from "./class.repository.js";
import { throwIfRejectedByDb } from "../utils/db-errors.js";

export interface StudentData {
  masv: number;
  matk: number;
  hoten: string;
  ngaySinh?: string | null;
  gioiTinh?: string | null;
  email?: string | null;
  chuong_trinh?: string | null;
  truong?: string | null;
  lop?: string | null;
  khoa?: number | null;
  trangThai?: string | null;
  cpa?: string | null;
  deletedAt?: Date | null;
}

const baseStudentColumns = {
  masv: sinhVien.masv,
  matk: sinhVien.matk,
  hoten: sinhVien.hoten,
  gioiTinh: sinhVien.gioiTinh,
  email: sinhVien.email,
  chuong_trinh: sinhVien.chuong_trinh,
  truong: sinhVien.truong,
  lop: sinhVien.lop,
  khoa: sinhVien.khoa,
  trangThai: sinhVien.trangThai,
  cpa: sinhVien.cpa,
  deletedAt: sinhVien.deletedAt,
};

const fullStudentColumns = {
  ...baseStudentColumns,
  ngaySinh: sinhVien.ngaySinh,
};

// Giữ ngaySinh tạm trên RAM nếu CSDL chưa chạy migration 0008, tránh mở circuit breaker
const extraNgaySinh = new Map<number, string | null>([
  [20210001, "2003-05-15"],
  [20210002, "2003-11-20"],
]);

let ngaySinhColumnReady: boolean | null = null;

async function hasNgaySinhColumn(): Promise<boolean> {
  if (!(await isDbConnected())) return false;
  if (ngaySinhColumnReady !== null) return ngaySinhColumnReady;
  try {
    const [row] = await client`
      SELECT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'sinh_vien' AND column_name = 'ngay_sinh'
      ) AS ready
    `;
    ngaySinhColumnReady = Boolean(row?.ready);
  } catch {
    ngaySinhColumnReady = false;
  }
  return ngaySinhColumnReady;
}

// In-memory fallback
let memoryStudents: StudentData[] = [
  {
    masv: 20210001,
    matk: 3,
    hoten: "Nguyễn Văn An",
    ngaySinh: "2003-05-15",
    gioiTinh: "Nam",
    email: "an.nv210001@sis.hust.edu.vn",
    chuong_trinh: "CNPM",
    truong: "Trường CNTT & TT",
    lop: "K66 - CNPM 01",
    khoa: 66,
    trangThai: "Học",
    cpa: "3.42",
  },
  {
    masv: 20210002,
    matk: 4,
    hoten: "Trần Thị Mai",
    ngaySinh: "2003-11-20",
    gioiTinh: "Nữ",
    email: "mai.tt210002@sis.hust.edu.vn",
    chuong_trinh: "CNPM",
    truong: "Trường CNTT & TT",
    lop: "K66 - CNPM 02",
    khoa: 66,
    trangThai: "Học",
    cpa: "3.65",
  },
];

export class StudentRepository {
  async findByMatk(matk: number): Promise<StudentData | null> {
    try {
      const withCol = await hasNgaySinhColumn();
      const [res] = await db
        .select(withCol ? fullStudentColumns : baseStudentColumns)
        .from(sinhVien)
        .where(and(eq(sinhVien.matk, matk), isNull(sinhVien.deletedAt)));
      if (res) {
        return {
          ...(res as StudentData),
          ngaySinh: withCol ? (res as StudentData).ngaySinh ?? null : (extraNgaySinh.get(res.masv) ?? null),
        };
      }
    } catch {
      // Fallback
    }
    const found = memoryStudents.find((s) => s.matk === matk && !s.deletedAt);
    return found || null;
  }

  async findByMasv(masv: number): Promise<StudentData | null> {
    try {
      const withCol = await hasNgaySinhColumn();
      const [res] = await db
        .select(withCol ? fullStudentColumns : baseStudentColumns)
        .from(sinhVien)
        .where(and(eq(sinhVien.masv, masv), isNull(sinhVien.deletedAt)));
      if (res) {
        return {
          ...(res as StudentData),
          ngaySinh: withCol ? (res as StudentData).ngaySinh ?? null : (extraNgaySinh.get(res.masv) ?? null),
        };
      }
    } catch {
      // Fallback
    }
    const found = memoryStudents.find((s) => s.masv === masv && !s.deletedAt);
    return found || null;
  }

  /** MSSV là khóa chính nên hồ sơ đã soft delete vẫn giữ mã. */
  async isMasvTaken(masv: number): Promise<boolean> {
    try {
      const [res] = await db.select({ masv: sinhVien.masv }).from(sinhVien).where(eq(sinhVien.masv, masv));
      if (res) return true;
    } catch {
      // Fallback
    }
    return memoryStudents.some((s) => s.masv === masv);
  }

  async findAll(filters: { search?: string; khoa?: number; lop?: string; limit?: number; offset?: number } = {}) {
    const limit = filters.limit || 20;
    const offset = filters.offset || 0;

    try {
      const conditions: (SQL<unknown> | undefined)[] = [isNull(sinhVien.deletedAt)];
      if (filters.khoa) conditions.push(eq(sinhVien.khoa, filters.khoa));
      if (filters.lop) conditions.push(eq(sinhVien.lop, filters.lop));
      if (filters.search) {
        const kw = `%${filters.search.trim()}%`;
        conditions.push(or(ilike(sinhVien.hoten, kw), ilike(sinhVien.email, kw)));
      }

      const validConditions = conditions.filter((c): c is SQL<unknown> => c !== undefined);
      const whereClause = validConditions.length > 0 ? and(...validConditions) : undefined;

      const [totalRec] = await db
        .select({ total: count() })
        .from(sinhVien)
        .where(whereClause);

      const withCol = await hasNgaySinhColumn();
      const items = await db
        .select(withCol ? fullStudentColumns : baseStudentColumns)
        .from(sinhVien)
        .where(whereClause)
        .orderBy(sinhVien.masv)
        .limit(limit)
        .offset(offset);

      return {
        items: items.map((item) => ({
          ...(item as StudentData),
          ngaySinh: withCol ? (item as StudentData).ngaySinh ?? null : (extraNgaySinh.get(item.masv) ?? null),
        })),
        total: Number(totalRec?.total || 0),
      };
    } catch {
      // Fallback
    }

    let list = memoryStudents.filter((s) => !s.deletedAt);
    if (filters.khoa) list = list.filter((s) => s.khoa === filters.khoa);
    if (filters.lop) list = list.filter((s) => s.lop === filters.lop);
    if (filters.search) {
      const kw = filters.search.toLowerCase();
      list = list.filter((s) => s.hoten.toLowerCase().includes(kw) || s.email?.toLowerCase().includes(kw));
    }
    list = [...list].sort((a, b) => a.masv - b.masv);
    return { items: list.slice(offset, offset + limit), total: list.length };
  }

  async create(data: StudentData): Promise<StudentData> {
    try {
      const withCol = await hasNgaySinhColumn();
      const { ngaySinh, ...rest } = data;
      const payload = withCol ? data : rest;
      const [res] = await db
        .insert(sinhVien)
        .values(payload as any)
        .returning(withCol ? fullStudentColumns : baseStudentColumns);
      if (res) {
        if (!withCol && ngaySinh !== undefined) extraNgaySinh.set(res.masv, ngaySinh ?? null);
        return {
          ...(res as StudentData),
          ngaySinh: withCol ? (res as StudentData).ngaySinh ?? null : (ngaySinh ?? null),
        };
      }
    } catch (err) {
      throwIfRejectedByDb(err);
    }
    memoryStudents.push(data);
    return data;
  }

  async update(masv: number, data: Partial<StudentData>): Promise<StudentData | null> {
    try {
      const withCol = await hasNgaySinhColumn();
      const { ngaySinh, ...rest } = data;
      if (!withCol && ngaySinh !== undefined) {
        extraNgaySinh.set(masv, ngaySinh ?? null);
      }
      const dbPatch = withCol ? data : rest;
      if (Object.keys(dbPatch).length === 0) {
        return this.findByMasv(masv);
      }
      const [res] = await db
        .update(sinhVien)
        .set(dbPatch as any)
        .where(eq(sinhVien.masv, masv))
        .returning(withCol ? fullStudentColumns : baseStudentColumns);
      if (res) {
        return {
          ...(res as StudentData),
          ngaySinh: withCol ? (res as StudentData).ngaySinh ?? null : (extraNgaySinh.get(masv) ?? null),
        };
      }
    } catch (err) {
      throwIfRejectedByDb(err);
    }
    const idx = memoryStudents.findIndex((s) => s.masv === masv);
    if (idx !== -1) {
      memoryStudents[idx] = { ...memoryStudents[idx], ...data };
      return memoryStudents[idx];
    }
    return null;
  }

  async softDelete(masv: number): Promise<boolean> {
    try {
      await db.update(sinhVien).set({ deletedAt: new Date() }).where(eq(sinhVien.masv, masv));
      return true;
    } catch (err) {
      throwIfRejectedByDb(err);
    }
    const idx = memoryStudents.findIndex((s) => s.masv === masv);
    if (idx !== -1) {
      memoryStudents[idx].deletedAt = new Date();
      return true;
    }
    return false;
  }

  /** Chỉ các lớp sinh viên đang tham gia và chưa bị xóa. */
  async getClassesByStudent(masv: number, semester?: string) {
    const malhIn = await classRepository.findIdsByStudent(masv);
    const { items } = await classRepository.findAll({ malhIn, semester, limit: 100 });
    return items;
  }

  /** sv_lh là thành viên hiện tại, dang_ky_lop là lịch sử đăng ký: luôn ghi cả hai. */
  async registerClass(masv: number, malh: number) {
    try {
      await db.transaction(async (tx) => {
        await tx.insert(svLh).values({ masv, malh }).onConflictDoNothing();
        await tx
          .insert(dangKyLop)
          .values({ masv, malh, trangThai: "DangHoc" })
          .onConflictDoUpdate({
            target: [dangKyLop.masv, dangKyLop.malh],
            set: { trangThai: "DangHoc", ngayDangKy: new Date() },
          });
      });
      return true;
    } catch (err) {
      throwIfRejectedByDb(err);
    }
    if (!academicMemory.svLh.some((x) => x.masv === masv && x.malh === malh)) {
      academicMemory.svLh.push({ masv, malh });
    }
    return true;
  }

  async unregisterClass(masv: number, malh: number) {
    try {
      await db.transaction(async (tx) => {
        await tx.delete(svLh).where(and(eq(svLh.masv, masv), eq(svLh.malh, malh)));
        await tx.update(dangKyLop).set({ trangThai: "DaHuy" }).where(and(eq(dangKyLop.masv, masv), eq(dangKyLop.malh, malh)));
      });
      return true;
    } catch (err) {
      throwIfRejectedByDb(err);
    }
    academicMemory.svLh = academicMemory.svLh.filter((x) => !(x.masv === masv && x.malh === malh));
    return true;
  }
}

export const studentRepository = new StudentRepository();
