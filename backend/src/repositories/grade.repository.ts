import { eq, and, SQL } from "drizzle-orm";
import { db } from "../db/index.js";
import { diem, lopHoc, hocPhan, sinhVien } from "../db/schema.js";
import { academicMemory } from "./academic.memory.js";
import { throwIfRejectedByDb } from "../utils/db-errors.js";

export interface GradeItem {
  madiem: number;
  masv: number;
  malh: number;
  diemQt: string | null;
  diemCk: string | null;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  malop?: string;
  mahp?: string;
  tenHocPhan?: string;
  tinChi?: number | null;
  trongsoQt?: string;
  hocKy?: string;
  hotenSinhVien?: string;
}

/** undefined = giữ nguyên, null = xóa trắng đầu điểm. */
export interface GradeWrite {
  masv: number;
  malh: number;
  diemQt?: number | null;
  diemCk?: number | null;
}

type GradeRow = Pick<GradeItem, "madiem" | "masv" | "malh" | "diemQt" | "diemCk" | "createdAt" | "updatedAt">;

const seedTimestamp = "2026-09-07T00:00:00.000Z";

// Chỉ dùng khi không có CSDL; thông tin lớp được ghép từ academicMemory lúc đọc.
let memoryGrades: GradeRow[] = [
  { madiem: 1, masv: 20210001, malh: 1, diemQt: "8.50", diemCk: "8.00", createdAt: seedTimestamp, updatedAt: seedTimestamp },
  { madiem: 2, masv: 20210001, malh: 2, diemQt: "9.00", diemCk: "9.00", createdAt: seedTimestamp, updatedAt: seedTimestamp },
  { madiem: 3, masv: 20210001, malh: 3, diemQt: "7.50", diemCk: "8.00", createdAt: seedTimestamp, updatedAt: seedTimestamp },
  { madiem: 4, masv: 20210002, malh: 1, diemQt: "9.50", diemCk: "9.00", createdAt: seedTimestamp, updatedAt: seedTimestamp },
  { madiem: 5, masv: 20210002, malh: 4, diemQt: "8.00", diemCk: "8.50", createdAt: seedTimestamp, updatedAt: seedTimestamp },
];
let nextMemoryId = memoryGrades.length + 1;

const memoryStudentNames: Record<number, string> = {
  20210001: "Nguyễn Văn An",
  20210002: "Trần Thị Mai",
};

const joinMemory = (row: GradeRow): GradeItem => {
  const lop = academicMemory.classes.find((c) => c.malh === row.malh);
  return {
    ...row,
    malop: lop?.malop,
    mahp: lop?.mahp,
    tenHocPhan: lop?.tenHocPhan,
    tinChi: lop?.tinChi,
    trongsoQt: lop?.trongsoQt,
    hocKy: lop?.hocKy,
    hotenSinhVien: memoryStudentNames[row.masv],
  };
};

/** Cột CHAR(n) của PostgreSQL được đệm khoảng trắng. */
const trimStrings = <T extends object>(row: T): T =>
  Object.fromEntries(Object.entries(row).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v])) as T;

const selectGrades = async (where: SQL | undefined): Promise<GradeItem[]> => {
  const rows = await db
    .select({
      madiem: diem.madiem,
      masv: diem.masv,
      malh: diem.malh,
      diemQt: diem.diemQt,
      diemCk: diem.diemCk,
      createdAt: diem.createdAt,
      updatedAt: diem.updatedAt,
      malop: lopHoc.malop,
      mahp: lopHoc.mahp,
      tenHocPhan: hocPhan.ten,
      tinChi: hocPhan.tinChiDaoTao,
      trongsoQt: lopHoc.trongsoQt,
      hocKy: lopHoc.hocKy,
      hotenSinhVien: sinhVien.hoten,
    })
    .from(diem)
    .innerJoin(lopHoc, eq(diem.malh, lopHoc.malh))
    .innerJoin(hocPhan, eq(lopHoc.mahp, hocPhan.mahp))
    .innerJoin(sinhVien, eq(diem.masv, sinhVien.masv))
    .where(where);
  return rows.map(trimStrings) as GradeItem[];
};

const toColumn = (value: number | null | undefined) =>
  value === undefined ? undefined : value === null ? null : value.toFixed(2);

export class GradeRepository {
  // Kết quả rỗng là kết quả thật: dữ liệu mẫu chỉ dùng khi CSDL không khả dụng.
  async getGradesByStudent(masv: number): Promise<GradeItem[]> {
    try {
      return await selectGrades(eq(diem.masv, masv));
    } catch {
      return memoryGrades.filter((g) => g.masv === masv).map(joinMemory);
    }
  }

  async getGradeByClassAndStudent(malh: number, masv: number): Promise<GradeItem | null> {
    try {
      const [row] = await selectGrades(and(eq(diem.malh, malh), eq(diem.masv, masv)));
      return row ?? null;
    } catch {
      const found = memoryGrades.find((g) => g.malh === malh && g.masv === masv);
      return found ? joinMemory(found) : null;
    }
  }

  async upsertGrade(data: GradeWrite): Promise<GradeItem> {
    const diemQt = toColumn(data.diemQt);
    const diemCk = toColumn(data.diemCk);
    const now = new Date();

    try {
      await db
        .insert(diem)
        .values({ masv: data.masv, malh: data.malh, diemQt, diemCk, createdAt: now, updatedAt: now })
        // Drizzle bỏ qua khóa undefined trong `set`, nên đầu điểm không gửi lên được giữ nguyên
        .onConflictDoUpdate({ target: [diem.masv, diem.malh], set: { diemQt, diemCk, updatedAt: now } });
      return (await this.getGradeByClassAndStudent(data.malh, data.masv))!;
    } catch (err) {
      throwIfRejectedByDb(err);
    }

    const nowIso = now.toISOString();
    let row = memoryGrades.find((g) => g.malh === data.malh && g.masv === data.masv);
    if (!row) {
      row = {
        madiem: nextMemoryId++,
        masv: data.masv,
        malh: data.malh,
        diemQt: null,
        diemCk: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      memoryGrades.push(row);
    } else {
      row.updatedAt = nowIso;
    }
    if (diemQt !== undefined) row.diemQt = diemQt;
    if (diemCk !== undefined) row.diemCk = diemCk;
    return joinMemory(row);
  }

  /** Trả false nếu không có dòng điểm nào để xóa. */
  async deleteGrade(malh: number, masv: number): Promise<boolean> {
    try {
      const deleted = await db
        .delete(diem)
        .where(and(eq(diem.malh, malh), eq(diem.masv, masv)))
        .returning({ madiem: diem.madiem });
      return deleted.length > 0;
    } catch (err) {
      throwIfRejectedByDb(err);
    }

    const before = memoryGrades.length;
    memoryGrades = memoryGrades.filter((g) => !(g.malh === malh && g.masv === masv));
    return memoryGrades.length < before;
  }
}

export const gradeRepository = new GradeRepository();
