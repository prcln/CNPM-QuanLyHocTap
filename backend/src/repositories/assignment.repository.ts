import { eq, and, isNull, inArray, or, ilike, SQL } from "drizzle-orm";
import { client, db, isDbConnected } from "../db/index.js";
import { baiTap, baiTapSinhVien, nhom, nhomSv, sinhVien, lopHoc, hocPhan } from "../db/schema.js";
import { academicMemory } from "./academic.memory.js";
import { throwIfRejectedByDb } from "../utils/db-errors.js";
import type { AssignmentPriorityLevel, AssignmentProgressStatus } from "../shared/deadline.js";

export interface AssignmentRow {
  mabt: number;
  malh: number;
  loai: string | null;
  noiDung: string | null;
  deadline: Date | null;
  nguoiTao: number | null;
  mucDoUuTienMacDinh: AssignmentPriorityLevel;
  soGioDuKienMacDinh: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
  malop?: string | null;
  mahp?: string | null;
  tenHocPhan?: string | null;
}

export interface StudentAssignmentProgress {
  mabt: number;
  masv: number;
  trangThai: AssignmentProgressStatus;
  mucDoUuTien: AssignmentPriorityLevel;
  soGioDuKien: number;
  completedAt: Date | null;
  updatedAt: Date;
}

export interface GroupRow {
  manhom: number;
  mabt: number;
  deTai: string | null;
  nguoiTao: number | null;
  createdAt: Date;
  deletedAt?: Date | null;
}

export interface GroupMemberRow {
  masv: number;
  hoten: string;
  email: string | null;
  lop: string | null;
}

const seedCreated = new Date("2026-12-01T01:00:00.000Z");

let memoryAssignments: AssignmentRow[] = [
  {
    mabt: 1,
    malh: 1,
    loai: "Bài tập lớn",
    noiDung: "Thiết kế kiến trúc hệ thống và xây dựng prototype cho CNPM-QLHT",
    deadline: new Date(Date.now() + 14 * 86400000),
    nguoiTao: 3, // sv_20210001
    mucDoUuTienMacDinh: "high",
    soGioDuKienMacDinh: 12,
    createdAt: seedCreated,
    updatedAt: seedCreated,
  },
  {
    mabt: 2,
    malh: 2,
    loai: "Thực hành mạng",
    noiDung: "Cấu hình Router Cisco và phân tích gói tin qua Wireshark",
    deadline: new Date(Date.now() + 7 * 86400000),
    nguoiTao: 3,
    mucDoUuTienMacDinh: "medium",
    soGioDuKienMacDinh: 4,
    createdAt: seedCreated,
    updatedAt: seedCreated,
  },
  {
    mabt: 3,
    malh: 1,
    loai: "Báo cáo tiến độ Sprint 1",
    noiDung: "Hoàn thiện SRS và tài liệu API Contract đồng bộ theo chuẩn RESTful",
    deadline: new Date(Date.now() + 2 * 86400000),
    nguoiTao: 3,
    mucDoUuTienMacDinh: "high",
    soGioDuKienMacDinh: 6,
    createdAt: seedCreated,
    updatedAt: seedCreated,
  },
  {
    mabt: 4,
    malh: 3,
    loai: "Bài tập SQL nâng cao",
    noiDung: "Tối ưu hóa truy vấn CSDL với chỉ mục Indexing và phân vùng Partitioning",
    deadline: new Date(Date.now() + 10 * 86400000),
    nguoiTao: 3,
    mucDoUuTienMacDinh: "medium",
    soGioDuKienMacDinh: 3,
    createdAt: seedCreated,
    updatedAt: seedCreated,
  },
];
let nextAssignmentId = memoryAssignments.length + 1;

const memoryProgress = new Map<string, StudentAssignmentProgress>();
const progressKey = (mabt: number, masv: number) => `${mabt}:${masv}`;

let memoryGroups: GroupRow[] = [
  {
    manhom: 1,
    mabt: 1,
    deTai: "Nhóm 01: Hệ thống Quản lý Học tập sinh viên ĐHBK Hà Nội",
    nguoiTao: 3,
    createdAt: seedCreated,
  },
];
let nextGroupId = memoryGroups.length + 1;

let memoryNhomSv: { manhom: number; masv: number }[] = [
  { manhom: 1, masv: 20210001 },
  { manhom: 1, masv: 20210002 },
];

const memoryStudentDirectory: Record<number, GroupMemberRow> = {
  20210001: { masv: 20210001, hoten: "Nguyễn Văn An", email: "an.nv210001@sis.hust.edu.vn", lop: "K66 - CNPM 01" },
  20210002: { masv: 20210002, hoten: "Trần Thị Mai", email: "mai.tt210002@sis.hust.edu.vn", lop: "K66 - CNPM 02" },
};

const enrichMemoryAssignment = (row: AssignmentRow): AssignmentRow => {
  const cls = academicMemory.classes.find((c) => c.malh === row.malh);
  return {
    ...row,
    malop: cls?.malop ?? row.malop ?? null,
    mahp: cls?.mahp ?? row.mahp ?? null,
    tenHocPhan: cls?.tenHocPhan ?? row.tenHocPhan ?? null,
  };
};

let schemaReady: boolean | null = null;

/**
 * Chỉ truy vấn Drizzle khi CSDL có đủ bảng mới của migration 0007 để không kích hoạt circuit breaker.
 */
async function canUseDb(): Promise<boolean> {
  if (!(await isDbConnected())) return false;
  if (schemaReady !== null) return schemaReady;
  try {
    const [row] = await client`
      SELECT
        to_regclass('bai_tap_sinh_vien') IS NOT NULL
        AND EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_name = 'bai_tap' AND column_name = 'nguoi_tao'
        ) AS ready
    `;
    schemaReady = Boolean(row?.ready);
  } catch {
    schemaReady = false;
  }
  return schemaReady;
}

const mapDbAssignment = (r: {
  mabt: number;
  malh: number;
  loai: string | null;
  noiDung: string | null;
  deadline: Date | null;
  nguoiTao: number | null;
  mucDoUuTienMacDinh: string;
  soGioDuKienMacDinh: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  malop?: string | null;
  mahp?: string | null;
  tenHocPhan?: string | null;
}): AssignmentRow => ({
  mabt: r.mabt,
  malh: r.malh,
  loai: r.loai,
  noiDung: r.noiDung,
  deadline: r.deadline,
  nguoiTao: r.nguoiTao,
  mucDoUuTienMacDinh: (r.mucDoUuTienMacDinh as AssignmentPriorityLevel) || "medium",
  soGioDuKienMacDinh: Number(r.soGioDuKienMacDinh ?? 3) || 3,
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
  deletedAt: r.deletedAt,
  malop: r.malop?.trim() ?? null,
  mahp: r.mahp?.trim() ?? null,
  tenHocPhan: r.tenHocPhan ?? null,
});

export class AssignmentRepository {
  async listByClasses(
    malhIds: number[],
    filters?: { malh?: number; search?: string },
  ): Promise<AssignmentRow[]> {
    const scopedIds =
      filters?.malh !== undefined
        ? malhIds.includes(filters.malh)
          ? [filters.malh]
          : []
        : malhIds;
    if (scopedIds.length === 0) return [];

    if (await canUseDb()) {
      const conditions: (SQL<unknown> | undefined)[] = [
        isNull(baiTap.deletedAt),
        inArray(baiTap.malh, scopedIds),
      ];
      if (filters?.search?.trim()) {
        const kw = `%${filters.search.trim()}%`;
        conditions.push(or(ilike(baiTap.loai, kw), ilike(baiTap.noiDung, kw)));
      }
      const rows = await db
        .select({
          mabt: baiTap.mabt,
          malh: baiTap.malh,
          loai: baiTap.loai,
          noiDung: baiTap.noiDung,
          deadline: baiTap.deadline,
          nguoiTao: baiTap.nguoiTao,
          mucDoUuTienMacDinh: baiTap.mucDoUuTienMacDinh,
          soGioDuKienMacDinh: baiTap.soGioDuKienMacDinh,
          createdAt: baiTap.createdAt,
          updatedAt: baiTap.updatedAt,
          deletedAt: baiTap.deletedAt,
          malop: lopHoc.malop,
          mahp: lopHoc.mahp,
          tenHocPhan: hocPhan.ten,
        })
        .from(baiTap)
        .leftJoin(lopHoc, eq(baiTap.malh, lopHoc.malh))
        .leftJoin(hocPhan, eq(lopHoc.mahp, hocPhan.mahp))
        .where(and(...conditions));
      return rows.map(mapDbAssignment);
    }

    let list = memoryAssignments.filter((a) => !a.deletedAt && scopedIds.includes(a.malh));
    if (filters?.search?.trim()) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (a) => (a.loai ?? "").toLowerCase().includes(q) || (a.noiDung ?? "").toLowerCase().includes(q),
      );
    }
    return list.map(enrichMemoryAssignment);
  }

  async findById(mabt: number): Promise<AssignmentRow | null> {
    if (await canUseDb()) {
      const [row] = await db
        .select({
          mabt: baiTap.mabt,
          malh: baiTap.malh,
          loai: baiTap.loai,
          noiDung: baiTap.noiDung,
          deadline: baiTap.deadline,
          nguoiTao: baiTap.nguoiTao,
          mucDoUuTienMacDinh: baiTap.mucDoUuTienMacDinh,
          soGioDuKienMacDinh: baiTap.soGioDuKienMacDinh,
          createdAt: baiTap.createdAt,
          updatedAt: baiTap.updatedAt,
          deletedAt: baiTap.deletedAt,
          malop: lopHoc.malop,
          mahp: lopHoc.mahp,
          tenHocPhan: hocPhan.ten,
        })
        .from(baiTap)
        .leftJoin(lopHoc, eq(baiTap.malh, lopHoc.malh))
        .leftJoin(hocPhan, eq(lopHoc.mahp, hocPhan.mahp))
        .where(and(eq(baiTap.mabt, mabt), isNull(baiTap.deletedAt)));
      return row ? mapDbAssignment(row) : null;
    }

    const found = memoryAssignments.find((a) => a.mabt === mabt && !a.deletedAt);
    return found ? enrichMemoryAssignment(found) : null;
  }

  async create(data: {
    malh: number;
    loai: string;
    noiDung: string;
    deadline: Date | null;
    nguoiTao: number;
    mucDoUuTienMacDinh: AssignmentPriorityLevel;
    soGioDuKienMacDinh: number;
  }): Promise<AssignmentRow> {
    const now = new Date();
    if (await canUseDb()) {
      try {
        const [inserted] = await db
          .insert(baiTap)
          .values({
            malh: data.malh,
            loai: data.loai,
            noiDung: data.noiDung,
            deadline: data.deadline,
            nguoiTao: data.nguoiTao,
            mucDoUuTienMacDinh: data.mucDoUuTienMacDinh,
            soGioDuKienMacDinh: data.soGioDuKienMacDinh.toFixed(2),
            createdAt: now,
            updatedAt: now,
          })
          .returning({ mabt: baiTap.mabt });
        return (await this.findById(inserted.mabt))!;
      } catch (err) {
        throwIfRejectedByDb(err);
        throw err;
      }
    }

    const created: AssignmentRow = {
      mabt: nextAssignmentId++,
      malh: data.malh,
      loai: data.loai,
      noiDung: data.noiDung,
      deadline: data.deadline,
      nguoiTao: data.nguoiTao,
      mucDoUuTienMacDinh: data.mucDoUuTienMacDinh,
      soGioDuKienMacDinh: data.soGioDuKienMacDinh,
      createdAt: now,
      updatedAt: now,
    };
    memoryAssignments.push(created);
    return enrichMemoryAssignment(created);
  }

  async update(
    mabt: number,
    data: Partial<{
      malh: number;
      loai: string;
      noiDung: string;
      deadline: Date | null;
      mucDoUuTienMacDinh: AssignmentPriorityLevel;
      soGioDuKienMacDinh: number;
    }>,
  ): Promise<AssignmentRow | null> {
    const now = new Date();
    if (await canUseDb()) {
      try {
        const setPayload: Record<string, unknown> = { updatedAt: now };
        if (data.malh !== undefined) setPayload.malh = data.malh;
        if (data.loai !== undefined) setPayload.loai = data.loai;
        if (data.noiDung !== undefined) setPayload.noiDung = data.noiDung;
        if (data.deadline !== undefined) setPayload.deadline = data.deadline;
        if (data.mucDoUuTienMacDinh !== undefined) setPayload.mucDoUuTienMacDinh = data.mucDoUuTienMacDinh;
        if (data.soGioDuKienMacDinh !== undefined) {
          setPayload.soGioDuKienMacDinh = data.soGioDuKienMacDinh.toFixed(2);
        }
        const rows = await db
          .update(baiTap)
          .set(setPayload)
          .where(and(eq(baiTap.mabt, mabt), isNull(baiTap.deletedAt)))
          .returning({ mabt: baiTap.mabt });
        return rows.length > 0 ? this.findById(mabt) : null;
      } catch (err) {
        throwIfRejectedByDb(err);
        throw err;
      }
    }

    const found = memoryAssignments.find((a) => a.mabt === mabt && !a.deletedAt);
    if (!found) return null;
    if (data.malh !== undefined) found.malh = data.malh;
    if (data.loai !== undefined) found.loai = data.loai;
    if (data.noiDung !== undefined) found.noiDung = data.noiDung;
    if (data.deadline !== undefined) found.deadline = data.deadline;
    if (data.mucDoUuTienMacDinh !== undefined) found.mucDoUuTienMacDinh = data.mucDoUuTienMacDinh;
    if (data.soGioDuKienMacDinh !== undefined) found.soGioDuKienMacDinh = data.soGioDuKienMacDinh;
    found.updatedAt = now;
    return enrichMemoryAssignment(found);
  }

  async softDelete(mabt: number): Promise<boolean> {
    const now = new Date();
    if (await canUseDb()) {
      const rows = await db
        .update(baiTap)
        .set({ deletedAt: now, updatedAt: now })
        .where(and(eq(baiTap.mabt, mabt), isNull(baiTap.deletedAt)))
        .returning({ mabt: baiTap.mabt });
      return rows.length > 0;
    }

    const found = memoryAssignments.find((a) => a.mabt === mabt && !a.deletedAt);
    if (!found) return false;
    found.deletedAt = now;
    found.updatedAt = now;
    return true;
  }

  async getProgressMap(masv: number, mabtIds: number[]): Promise<Map<number, StudentAssignmentProgress>> {
    const map = new Map<number, StudentAssignmentProgress>();
    if (mabtIds.length === 0) return map;

    if (await canUseDb()) {
      const rows = await db
        .select()
        .from(baiTapSinhVien)
        .where(and(eq(baiTapSinhVien.masv, masv), inArray(baiTapSinhVien.mabt, mabtIds)));
      for (const r of rows) {
        map.set(r.mabt, {
          mabt: r.mabt,
          masv: r.masv,
          trangThai: (r.trangThai as AssignmentProgressStatus) || "pending",
          mucDoUuTien: (r.mucDoUuTien as AssignmentPriorityLevel) || "medium",
          soGioDuKien: Number(r.soGioDuKien ?? 3) || 3,
          completedAt: r.completedAt,
          updatedAt: r.updatedAt,
        });
      }
      return map;
    }

    for (const id of mabtIds) {
      const p = memoryProgress.get(progressKey(id, masv));
      if (p) map.set(id, p);
    }
    return map;
  }

  async upsertProgress(
    mabt: number,
    masv: number,
    patch: {
      trangThai: AssignmentProgressStatus;
      mucDoUuTien: AssignmentPriorityLevel;
      soGioDuKien: number;
    },
  ): Promise<StudentAssignmentProgress> {
    const now = new Date();
    const completedAt = patch.trangThai === "completed" ? now : null;

    if (await canUseDb()) {
      try {
        const [saved] = await db
          .insert(baiTapSinhVien)
          .values({
            mabt,
            masv,
            trangThai: patch.trangThai,
            mucDoUuTien: patch.mucDoUuTien,
            soGioDuKien: patch.soGioDuKien.toFixed(2),
            completedAt,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: [baiTapSinhVien.mabt, baiTapSinhVien.masv],
            set: {
              trangThai: patch.trangThai,
              mucDoUuTien: patch.mucDoUuTien,
              soGioDuKien: patch.soGioDuKien.toFixed(2),
              completedAt,
              updatedAt: now,
            },
          })
          .returning();
        return {
          mabt: saved.mabt,
          masv: saved.masv,
          trangThai: saved.trangThai as AssignmentProgressStatus,
          mucDoUuTien: saved.mucDoUuTien as AssignmentPriorityLevel,
          soGioDuKien: Number(saved.soGioDuKien ?? 3) || 3,
          completedAt: saved.completedAt,
          updatedAt: saved.updatedAt,
        };
      } catch (err) {
        throwIfRejectedByDb(err);
        throw err;
      }
    }

    const record: StudentAssignmentProgress = {
      mabt,
      masv,
      trangThai: patch.trangThai,
      mucDoUuTien: patch.mucDoUuTien,
      soGioDuKien: patch.soGioDuKien,
      completedAt,
      updatedAt: now,
    };
    memoryProgress.set(progressKey(mabt, masv), record);
    return record;
  }

  // ==================== GROUPS ====================

  async getGroupsByAssignment(mabt: number): Promise<GroupRow[]> {
    if (await canUseDb()) {
      const rows = await db
        .select()
        .from(nhom)
        .where(and(eq(nhom.mabt, mabt), isNull(nhom.deletedAt)));
      return rows as GroupRow[];
    }
    return memoryGroups.filter((g) => g.mabt === mabt && !g.deletedAt);
  }

  async getGroupById(manhom: number): Promise<GroupRow | null> {
    if (await canUseDb()) {
      const [row] = await db
        .select()
        .from(nhom)
        .where(and(eq(nhom.manhom, manhom), isNull(nhom.deletedAt)));
      return row ? (row as GroupRow) : null;
    }
    return memoryGroups.find((g) => g.manhom === manhom && !g.deletedAt) ?? null;
  }

  async createGroup(data: { mabt: number; deTai: string; nguoiTao: number }): Promise<GroupRow> {
    const now = new Date();
    if (await canUseDb()) {
      try {
        const [res] = await db
          .insert(nhom)
          .values({
            mabt: data.mabt,
            deTai: data.deTai,
            nguoiTao: data.nguoiTao,
            createdAt: now,
          })
          .returning();
        return res as GroupRow;
      } catch (err) {
        throwIfRejectedByDb(err);
        throw err;
      }
    }

    const created: GroupRow = {
      manhom: nextGroupId++,
      mabt: data.mabt,
      deTai: data.deTai,
      nguoiTao: data.nguoiTao,
      createdAt: now,
    };
    memoryGroups.push(created);
    return created;
  }

  async updateGroup(manhom: number, deTai: string): Promise<GroupRow | null> {
    if (await canUseDb()) {
      const [res] = await db
        .update(nhom)
        .set({ deTai })
        .where(and(eq(nhom.manhom, manhom), isNull(nhom.deletedAt)))
        .returning();
      return res ? (res as GroupRow) : null;
    }

    const found = memoryGroups.find((g) => g.manhom === manhom && !g.deletedAt);
    if (!found) return null;
    found.deTai = deTai;
    return found;
  }

  async softDeleteGroup(manhom: number): Promise<boolean> {
    const now = new Date();
    if (await canUseDb()) {
      await db.delete(nhomSv).where(eq(nhomSv.manhom, manhom));
      const rows = await db
        .update(nhom)
        .set({ deletedAt: now })
        .where(and(eq(nhom.manhom, manhom), isNull(nhom.deletedAt)))
        .returning({ manhom: nhom.manhom });
      return rows.length > 0;
    }

    const found = memoryGroups.find((g) => g.manhom === manhom && !g.deletedAt);
    if (!found) return false;
    found.deletedAt = now;
    memoryNhomSv = memoryNhomSv.filter((x) => x.manhom !== manhom);
    return true;
  }

  async getGroupMembers(manhom: number): Promise<GroupMemberRow[]> {
    if (await canUseDb()) {
      return db
        .select({
          masv: sinhVien.masv,
          hoten: sinhVien.hoten,
          email: sinhVien.email,
          lop: sinhVien.lop,
        })
        .from(nhomSv)
        .innerJoin(sinhVien, eq(nhomSv.masv, sinhVien.masv))
        .where(eq(nhomSv.manhom, manhom));
    }

    const svIds = memoryNhomSv.filter((x) => x.manhom === manhom).map((x) => x.masv);
    return svIds.map(
      (masv) =>
        memoryStudentDirectory[masv] ?? {
          masv,
          hoten: `Sinh viên ${masv}`,
          email: `sv${masv}@sis.hust.edu.vn`,
          lop: "CNPM",
        },
    );
  }

  async findStudentGroupInAssignment(mabt: number, masv: number): Promise<GroupRow | null> {
    const groups = await this.getGroupsByAssignment(mabt);
    for (const g of groups) {
      const members = await this.getGroupMembers(g.manhom);
      if (members.some((m) => m.masv === masv)) return g;
    }
    return null;
  }

  async addMemberToGroup(manhom: number, masv: number): Promise<void> {
    if (await canUseDb()) {
      try {
        await db.insert(nhomSv).values({ manhom, masv }).onConflictDoNothing();
        return;
      } catch (err) {
        throwIfRejectedByDb(err);
        throw err;
      }
    }

    if (!memoryNhomSv.some((x) => x.manhom === manhom && x.masv === masv)) {
      memoryNhomSv.push({ manhom, masv });
    }
  }

  async removeMemberFromGroup(manhom: number, masv: number): Promise<boolean> {
    if (await canUseDb()) {
      const deleted = await db
        .delete(nhomSv)
        .where(and(eq(nhomSv.manhom, manhom), eq(nhomSv.masv, masv)))
        .returning({ masv: nhomSv.masv });
      return deleted.length > 0;
    }

    const before = memoryNhomSv.length;
    memoryNhomSv = memoryNhomSv.filter((x) => !(x.manhom === manhom && x.masv === masv));
    return memoryNhomSv.length < before;
  }
}

export const assignmentRepository = new AssignmentRepository();
