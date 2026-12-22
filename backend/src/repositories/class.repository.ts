import { eq, and, isNull, count, ilike, inArray, ne, or, SQL } from "drizzle-orm";
import { db } from "../db/index.js";
import { diem, lopHoc, hocPhan, svLh, teacherAssistant, sinhVien } from "../db/schema.js";
import { academicMemory, ClassData } from "./academic.memory.js";
import { throwIfRejectedByDb } from "../utils/db-errors.js";
import { AppError } from "../utils/response.utils.js";

export type { ClassData };

export interface ClassFilters {
  semester?: string;
  courseId?: string;
  search?: string;
  limit?: number;
  offset?: number;
  /** Giới hạn theo quyền của người xem; mảng rỗng nghĩa là không được thấy lớp nào. */
  malhIn?: number[];
}

const classColumns = {
  malh: lopHoc.malh,
  mahp: lopHoc.mahp,
  malop: lopHoc.malop,
  hocKy: lopHoc.hocKy,
  hocKyPhu: lopHoc.hocKyPhu,
  malhLt: lopHoc.malhLt,
  loai: lopHoc.loai,
  trongsoQt: lopHoc.trongsoQt,
  hinhthucGiangday: lopHoc.hinhthucGiangday,
  deletedAt: lopHoc.deletedAt,
  tenHocPhan: hocPhan.ten,
  tinChi: hocPhan.tinChiDaoTao,
};

/** Cột CHAR(n) của PostgreSQL được đệm khoảng trắng. */
const trimStrings = <T extends object>(row: T): T =>
  Object.fromEntries(Object.entries(row).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v])) as T;

export class ClassRepository {
  async findAll(filters: ClassFilters = {}): Promise<{ items: ClassData[]; total: number }> {
    const limit = filters.limit || 20;
    const offset = filters.offset || 0;
    if (filters.malhIn && filters.malhIn.length === 0) return { items: [], total: 0 };

    try {
      const conditions: (SQL<unknown> | undefined)[] = [isNull(lopHoc.deletedAt)];
      if (filters.malhIn) conditions.push(inArray(lopHoc.malh, filters.malhIn));
      if (filters.semester) conditions.push(eq(lopHoc.hocKy, filters.semester));
      if (filters.courseId) conditions.push(eq(lopHoc.mahp, filters.courseId));
      if (filters.search) {
        const kw = `%${filters.search.trim()}%`;
        conditions.push(or(ilike(lopHoc.malop, kw), ilike(lopHoc.mahp, kw), ilike(hocPhan.ten, kw)));
      }
      const whereClause = and(...conditions);

      const [totalRec] = await db
        .select({ total: count() })
        .from(lopHoc)
        .leftJoin(hocPhan, eq(lopHoc.mahp, hocPhan.mahp))
        .where(whereClause);

      const rows = await db
        .select(classColumns)
        .from(lopHoc)
        .leftJoin(hocPhan, eq(lopHoc.mahp, hocPhan.mahp))
        .where(whereClause)
        .orderBy(lopHoc.malh)
        .limit(limit)
        .offset(offset);

      // Kết quả rỗng là kết quả thật: không được thay bằng dữ liệu mẫu
      return { items: rows.map(trimStrings) as ClassData[], total: Number(totalRec?.total || 0) };
    } catch {
      // CSDL không khả dụng
    }

    let list = academicMemory.classes.filter((c) => !c.deletedAt);
    if (filters.malhIn) list = list.filter((c) => filters.malhIn!.includes(c.malh));
    if (filters.semester) list = list.filter((c) => c.hocKy === filters.semester);
    if (filters.courseId) list = list.filter((c) => c.mahp.toUpperCase() === filters.courseId!.toUpperCase());
    if (filters.search) {
      const kw = filters.search.toLowerCase();
      list = list.filter((c) => c.malop.includes(kw) || c.mahp.toLowerCase().includes(kw) || c.tenHocPhan?.toLowerCase().includes(kw));
    }
    return { items: list.slice(offset, offset + limit), total: list.length };
  }

  async findByMalh(malh: number, options: { includeDeleted?: boolean } = {}): Promise<ClassData | null> {
    try {
      const [row] = await db
        .select(classColumns)
        .from(lopHoc)
        .leftJoin(hocPhan, eq(lopHoc.mahp, hocPhan.mahp))
        .where(and(eq(lopHoc.malh, malh), options.includeDeleted ? undefined : isNull(lopHoc.deletedAt)));
      return row ? (trimStrings(row) as ClassData) : null;
    } catch {
      // CSDL không khả dụng
    }
    const found = academicMemory.classes.find((c) => c.malh === malh && (options.includeDeleted || !c.deletedAt));
    return found || null;
  }

  async isMalopTaken(malop: string, hocKy: string): Promise<boolean> {
    try {
      const [row] = await db
        .select({ malh: lopHoc.malh })
        .from(lopHoc)
        .where(and(eq(lopHoc.malop, malop), eq(lopHoc.hocKy, hocKy)));
      return Boolean(row);
    } catch {
      return academicMemory.classes.some((c) => c.malop === malop && c.hocKy === hocKy);
    }
  }

  async nextAvailableMalop(hocKy: string): Promise<string> {
    for (let candidate = 900001; candidate <= 999999; candidate++) {
      const malop = String(candidate);
      if (!(await this.isMalopTaken(malop, hocKy))) return malop;
    }
    throw new AppError("Không còn mã lớp trống trong học kỳ này", 409);
  }

  async create(data: Omit<ClassData, "malh">): Promise<ClassData> {
    const { tenHocPhan, tinChi, ...row } = data;
    try {
      const [res] = await db.insert(lopHoc).values(row as typeof lopHoc.$inferInsert).returning();
      if (res) return trimStrings(res) as ClassData;
    } catch (err) {
      throwIfRejectedByDb(err);
    }
    // Giống UNIQUE(malop, hoc_ky) trong CSDL, tính cả lớp đã xóa mềm
    const existing = academicMemory.classes.find((c) => c.malop === data.malop && c.hocKy === data.hocKy);
    if (existing) {
      if (existing.deletedAt) {
        throw new AppError("Lớp học đã bị xóa và không thể tự động khôi phục.", 409);
      }
      throw new AppError("Mã lớp đã tồn tại trong học kỳ này", 409);
    }
    const newClass: ClassData = {
      malh: Math.max(0, ...academicMemory.classes.map((c) => c.malh)) + 1,
      ...row,
      tenHocPhan,
      tinChi,
    };
    academicMemory.classes.push(newClass);
    return newClass;
  }

  async update(malh: number, data: Partial<ClassData>): Promise<ClassData | null> {
    try {
      const [res] = await db
        .update(lopHoc)
        .set(data as Partial<typeof lopHoc.$inferInsert>)
        .where(and(eq(lopHoc.malh, malh), isNull(lopHoc.deletedAt)))
        .returning();
      return res ? (trimStrings(res) as ClassData) : null;
    } catch (err) {
      throwIfRejectedByDb(err);
    }
    const found = academicMemory.classes.find((c) => c.malh === malh && !c.deletedAt);
    if (!found) return null;
    return Object.assign(found, data);
  }

  /** Chỉ đánh dấu đã xóa; điểm, đăng ký và bài tập giữ nguyên. */
  async softDelete(malh: number, deletedBy: number): Promise<boolean> {
    const mark = { deletedAt: new Date(), deletedBy };
    try {
      const rows = await db
        .update(lopHoc)
        .set(mark)
        .where(and(eq(lopHoc.malh, malh), isNull(lopHoc.deletedAt)))
        .returning({ malh: lopHoc.malh });
      return rows.length > 0;
    } catch (err) {
      throwIfRejectedByDb(err);
    }
    const found = academicMemory.classes.find((c) => c.malh === malh && !c.deletedAt);
    if (!found) return false;
    Object.assign(found, mark);
    return true;
  }

  async findIdsByStudent(masv: number): Promise<number[]> {
    try {
      const rows = await db.select({ malh: svLh.malh }).from(svLh).where(eq(svLh.masv, masv));
      return rows.map((r) => r.malh);
    } catch {
      return academicMemory.svLh.filter((x) => x.masv === masv).map((x) => x.malh);
    }
  }

  /**
   * Lớp và học phần (trong `mahps`) đang có sinh viên khác học hoặc có điểm của sinh viên khác.
   * Tính cả lớp đã xóa mềm vì điểm cũ vẫn dùng tên, tín chỉ và trọng số của chúng.
   */
  async findSharedWithOthers(masv: number, mahps: string[]): Promise<{ malh: Set<number>; mahp: Set<string> }> {
    let rows: { malh: number; mahp: string }[] = [];
    if (mahps.length > 0) {
      try {
        const members = db
          .selectDistinct({ malh: lopHoc.malh, mahp: lopHoc.mahp })
          .from(svLh)
          .innerJoin(lopHoc, eq(svLh.malh, lopHoc.malh))
          .where(and(inArray(lopHoc.mahp, mahps), ne(svLh.masv, masv)));
        const graded = db
          .selectDistinct({ malh: lopHoc.malh, mahp: lopHoc.mahp })
          .from(diem)
          .innerJoin(lopHoc, eq(diem.malh, lopHoc.malh))
          .where(and(inArray(lopHoc.mahp, mahps), ne(diem.masv, masv)));
        rows = [...(await members), ...(await graded)];
      } catch {
        const others = new Set(academicMemory.svLh.filter((x) => x.masv !== masv).map((x) => x.malh));
        rows = academicMemory.classes.filter((c) => mahps.includes(c.mahp) && others.has(c.malh));
      }
    }
    return { malh: new Set(rows.map((r) => r.malh)), mahp: new Set(rows.map((r) => r.mahp.trim())) };
  }

  async findIdsByAssistant(masv: number): Promise<number[]> {
    try {
      const rows = await db.select({ malh: teacherAssistant.malh }).from(teacherAssistant).where(eq(teacherAssistant.masv, masv));
      return rows.map((r) => r.malh);
    } catch {
      return academicMemory.ta.filter((x) => x.masv === masv).map((x) => x.malh);
    }
  }

  async getStudentsInClass(malh: number) {
    try {
      const rows = await db
        .select({
          masv: sinhVien.masv,
          hoten: sinhVien.hoten,
          email: sinhVien.email,
          lop: sinhVien.lop,
        })
        .from(svLh)
        .innerJoin(sinhVien, eq(svLh.masv, sinhVien.masv))
        .where(eq(svLh.malh, malh));
      return rows;
    } catch {
      // Fallback
    }
    const svIds = academicMemory.svLh.filter((x) => x.malh === malh).map((x) => x.masv);
    return [
      { masv: 20210001, hoten: "Nguyễn Văn An", email: "an.nv210001@sis.hust.edu.vn", lop: "K66 - CNPM 01" },
      { masv: 20210002, hoten: "Trần Thị Mai", email: "mai.tt210002@sis.hust.edu.vn", lop: "K66 - CNPM 02" },
    ].filter((s) => svIds.includes(s.masv));
  }

  async getTeachingAssistants(malh: number) {
    try {
      const rows = await db
        .select({
          masv: sinhVien.masv,
          hoten: sinhVien.hoten,
          email: sinhVien.email,
        })
        .from(teacherAssistant)
        .innerJoin(sinhVien, eq(teacherAssistant.masv, sinhVien.masv))
        .where(eq(teacherAssistant.malh, malh));
      return rows;
    } catch {
      // Fallback
    }
    const taIds = academicMemory.ta.filter((x) => x.malh === malh).map((x) => x.masv);
    return [
      { masv: 20210002, hoten: "Trần Thị Mai", email: "mai.tt210002@sis.hust.edu.vn" },
    ].filter((s) => taIds.includes(s.masv));
  }

  async addTeachingAssistant(malh: number, masv: number) {
    try {
      await db.insert(teacherAssistant).values({ malh, masv }).onConflictDoNothing();
      return true;
    } catch (err) {
      throwIfRejectedByDb(err);
    }
    if (!academicMemory.ta.some((x) => x.malh === malh && x.masv === masv)) {
      academicMemory.ta.push({ malh, masv });
    }
    return true;
  }

  async removeTeachingAssistant(malh: number, masv: number) {
    try {
      await db.delete(teacherAssistant).where(and(eq(teacherAssistant.malh, malh), eq(teacherAssistant.masv, masv)));
      return true;
    } catch {
      // Fallback
    }
    academicMemory.ta = academicMemory.ta.filter((x) => !(x.malh === malh && x.masv === masv));
    return true;
  }
}

export const classRepository = new ClassRepository();
