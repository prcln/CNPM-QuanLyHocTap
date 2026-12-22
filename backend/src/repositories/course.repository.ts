import { eq, and, isNull, count, ilike, or, SQL } from "drizzle-orm";
import { db } from "../db/index.js";
import { hocPhan } from "../db/schema.js";
import { academicMemory } from "./academic.memory.js";
import { throwIfRejectedByDb } from "../utils/db-errors.js";
import { AppError } from "../utils/response.utils.js";

export interface CourseData {
  mahp: string;
  ten: string;
  truong?: string | null;
  batBuoc?: boolean | null;
  tinChiDaoTao?: number | null;
  tinChiHocPhi?: number | null;
  phanBo?: string | null;
  noiDung?: string | null;
  deletedAt?: Date | null;
  deletedBy?: number | null;
  id?: string;
  code?: string;
  name?: string;
  credits?: number;
  instructor?: string;
  description?: string;
}

let memoryCourses: CourseData[] = [
  { mahp: "IT3040", ten: "Kỹ thuật phần mềm", truong: "Trường CNTT & TT", batBuoc: true, tinChiDaoTao: 3, tinChiHocPhi: 3, phanBo: "3(2-1-0-6)", noiDung: "Agile/Scrum, UML, Software Architecture" },
  { mahp: "IT3080", ten: "Mạng máy tính", truong: "Trường CNTT & TT", batBuoc: true, tinChiDaoTao: 3, tinChiHocPhi: 3, phanBo: "3(2-1-0-6)", noiDung: "OSI, TCP/IP, Routing" },
  { mahp: "IT3100", ten: "Cơ sở dữ liệu", truong: "Trường CNTT & TT", batBuoc: true, tinChiDaoTao: 3, tinChiHocPhi: 3, phanBo: "3(2-1-0-6)", noiDung: "ERD, SQL, Transaction" },
  { mahp: "IT4015", ten: "Kiến trúc hệ thống phần mềm", truong: "Trường CNTT & TT", batBuoc: false, tinChiDaoTao: 3, tinChiHocPhi: 3, phanBo: "3(2-1-0-6)", noiDung: "Microservices, Distributed Systems" },
  { mahp: "MI1110", ten: "Giải tích 1", truong: "Viện Toán ứng dụng & Tin học", batBuoc: true, tinChiDaoTao: 4, tinChiHocPhi: 4, phanBo: "4(3-2-0-8)", noiDung: "Phép tính vi phân và tích phân" },
];

export class CourseRepository {
  async findAll(filters: { search?: string; limit?: number; offset?: number } = {}) {
    const limit = filters.limit || 20;
    const offset = filters.offset || 0;

    try {
      const conditions: (SQL<unknown> | undefined)[] = [isNull(hocPhan.deletedAt)];
      if (filters.search) {
        const kw = `%${filters.search.trim()}%`;
        conditions.push(or(ilike(hocPhan.mahp, kw), ilike(hocPhan.ten, kw)));
      }

      const validConditions = conditions.filter((c): c is SQL<unknown> => c !== undefined);
      const whereClause = validConditions.length > 0 ? and(...validConditions) : undefined;

      const [totalRec] = await db
        .select({ total: count() })
        .from(hocPhan)
        .where(whereClause);

      const items = await db
        .select()
        .from(hocPhan)
        .where(whereClause)
        .limit(limit)
        .offset(offset);

      {
        const mapped = items.map((c) => ({
          ...c,
          mahp: c.mahp.trim(),
          id: c.mahp.trim(),
          code: c.mahp.trim(),
          name: c.ten,
          instructor: c.truong || "Bộ môn phân công",
          credits: c.tinChiDaoTao || 3,
          description: c.noiDung || "",
        }));
        return { items: mapped as CourseData[], total: Number(totalRec?.total || 0) };
      }
    } catch {
      // Fallback
    }

    let list = memoryCourses.filter((c) => !c.deletedAt);
    if (filters.search) {
      const kw = filters.search.toLowerCase();
      list = list.filter((c) => c.mahp.toLowerCase().includes(kw) || c.ten.toLowerCase().includes(kw));
    }
    const mapped = list.map((c) => ({
      ...c,
      id: c.mahp,
      code: c.mahp,
      name: c.ten,
      instructor: c.truong || "Bộ môn phân công",
      credits: c.tinChiDaoTao || 3,
      description: c.noiDung || "",
    }));
    return { items: mapped.slice(offset, offset + limit), total: list.length };
  }

  async findByMahp(mahp: string, options: { includeDeleted?: boolean } = {}): Promise<CourseData | null> {
    try {
      const [res] = await db
        .select()
        .from(hocPhan)
        .where(and(eq(hocPhan.mahp, mahp), options.includeDeleted ? undefined : isNull(hocPhan.deletedAt)));
      if (!res) return null;
      {
        return {
          ...res,
          mahp: res.mahp.trim(),
          id: res.mahp.trim(),
          code: res.mahp.trim(),
          name: res.ten,
          instructor: res.truong || "Bộ môn phân công",
          credits: res.tinChiDaoTao || 3,
          description: res.noiDung || "",
        } as CourseData;
      }
    } catch {
      // Fallback
    }
    const found = memoryCourses.find(
      (c) => c.mahp.toUpperCase() === mahp.toUpperCase() && (options.includeDeleted || !c.deletedAt)
    );
    if (!found) return null;
    return {
      ...found,
      id: found.mahp,
      code: found.mahp,
      name: found.ten,
      instructor: found.truong || "Bộ môn phân công",
      credits: found.tinChiDaoTao || 3,
      description: found.noiDung || "",
    };
  }

  async create(data: CourseData): Promise<CourseData> {
    try {
      const [res] = await db.insert(hocPhan).values(data as typeof hocPhan.$inferInsert).returning();
      if (res) return res as CourseData;
    } catch (err) {
      throwIfRejectedByDb(err);
    }
    const existing = memoryCourses.find((c) => c.mahp.toUpperCase() === data.mahp.toUpperCase());
    if (existing) {
      if (existing.deletedAt) {
        throw new AppError("Học phần đã bị xóa và không thể tự động khôi phục. Vui lòng liên hệ quản trị viên.", 409);
      }
      throw new AppError("Mã học phần đã tồn tại", 409);
    }
    memoryCourses.push(data);
    return data;
  }

  async update(mahp: string, data: Partial<CourseData>): Promise<CourseData | null> {
    try {
      const [res] = await db
        .update(hocPhan)
        .set(data as any)
        .where(eq(hocPhan.mahp, mahp))
        .returning();
      return res ? (res as CourseData) : null;
    } catch (err) {
      throwIfRejectedByDb(err);
    }
    const idx = memoryCourses.findIndex((c) => c.mahp.toUpperCase() === mahp.toUpperCase());
    if (idx !== -1) {
      memoryCourses[idx] = { ...memoryCourses[idx], ...data };
      for (const cls of academicMemory.classes) {
        if (cls.mahp.toUpperCase() === mahp.toUpperCase()) {
          if (data.ten !== undefined) cls.tenHocPhan = data.ten;
          if (data.tinChiDaoTao !== undefined) cls.tinChi = data.tinChiDaoTao;
        }
      }
      return memoryCourses[idx];
    }
    return null;
  }

  /** Học phần bị ẩn khỏi danh mục; các lớp đã mở và điểm của chúng giữ nguyên. */
  async softDelete(mahp: string, deletedBy: number): Promise<boolean> {
    const mark = { deletedAt: new Date(), deletedBy };
    try {
      const rows = await db
        .update(hocPhan)
        .set(mark)
        .where(and(eq(hocPhan.mahp, mahp), isNull(hocPhan.deletedAt)))
        .returning({ mahp: hocPhan.mahp });
      return rows.length > 0;
    } catch (err) {
      throwIfRejectedByDb(err);
    }
    const found = memoryCourses.find((c) => c.mahp.toUpperCase() === mahp.toUpperCase() && !c.deletedAt);
    if (!found) return false;
    Object.assign(found, mark);
    return true;
  }
}

export const courseRepository = new CourseRepository();
