import { eq, and, isNull } from "drizzle-orm";
import { db } from "../db/index.js";
import { giangVien } from "../db/schema.js";
import { throwIfRejectedByDb } from "../utils/db-errors.js";

export interface LecturerData {
  magv: number;
  matk: number;
  hoten: string;
  gioiTinh?: string | null;
  email?: string | null;
  truong?: string | null;
  deletedAt?: Date | null;
}

let memoryLecturers: LecturerData[] = [
  {
    magv: 82,
    matk: 2,
    hoten: "TS. Nguyễn Thu Hường",
    gioiTinh: "Nữ",
    email: "huong.nt@soict.hust.edu.vn",
    truong: "Bộ môn Công nghệ Phần mềm",
  },
];

export class LecturerRepository {
  async findByMatk(matk: number): Promise<LecturerData | null> {
    try {
      const [res] = await db
        .select()
        .from(giangVien)
        .where(and(eq(giangVien.matk, matk), isNull(giangVien.deletedAt)));
      if (res) return res as LecturerData;
    } catch {
      // Fallback
    }
    const found = memoryLecturers.find((g) => g.matk === matk && !g.deletedAt);
    return found || null;
  }

  async findByMagv(magv: number): Promise<LecturerData | null> {
    try {
      const [res] = await db
        .select()
        .from(giangVien)
        .where(and(eq(giangVien.magv, magv), isNull(giangVien.deletedAt)));
      if (res) return res as LecturerData;
    } catch {
      // Fallback
    }
    const found = memoryLecturers.find((g) => g.magv === magv && !g.deletedAt);
    return found || null;
  }

  async create(data: LecturerData): Promise<LecturerData> {
    try {
      const [res] = await db.insert(giangVien).values(data as any).returning();
      if (res) return res as LecturerData;
    } catch (err) {
      throwIfRejectedByDb(err);
    }
    memoryLecturers.push(data);
    return data;
  }
}

export const lecturerRepository = new LecturerRepository();
