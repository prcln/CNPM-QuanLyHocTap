import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "../db/index.js";
import { lichHoc, lopHoc, hocPhan, svLh, tietHoc, tuanHoc, kyHoc } from "../db/schema.js";
import { academicMemory } from "./academic.memory.js";
import { throwIfRejectedByDb } from "../utils/db-errors.js";
import { DEFAULT_PERIODS, SessionInput } from "../utils/schedule.utils.js";

export interface ScheduleItem extends SessionInput {
  malichhoc: number;
  malh: number;
  malop: string;
  mahp: string;
  tenHocPhan: string;
  loai: string | null;
  hocKy: string;
  malhLt: number | null;
  gioBatDau: string;
  gioKetThuc: string;
}

export interface Semester {
  hocKy: string;
  ngayBatDau: string;
  soTuan: number;
}

export interface ScheduleFilter {
  /** Mảng rỗng = không được thấy lớp nào */
  malhIn?: number[];
  semester?: string;
  malichhoc?: number;
}

type MemorySession = SessionInput & { malichhoc: number; malh: number };

const seed = (malichhoc: number, ngayTrongTuan: number, tietBatDau: number, diaDiem: string, phongHoc: string): MemorySession => ({
  malichhoc, malh: malichhoc, ngayTrongTuan, tietBatDau, tietKetThuc: tietBatDau + 2, diaDiem, phongHoc, tuanHoc: [],
});

let memorySessions: MemorySession[] = [
  seed(1, 2, 1, "D3-5", "D3-5-201"),
  seed(2, 3, 7, "B1", "B1-302"),
  seed(3, 4, 4, "D9", "D9-401"),
  seed(4, 5, 1, "TC", "TC-101"),
];
let lastSessionId = 4;
const memorySemesters: Semester[] = [{ hocKy: "20261", ngayBatDau: "2026-09-07", soTuan: 20 }];

type Periods = typeof DEFAULT_PERIODS;

const withTimes = <T extends SessionInput>(session: T, periods: Periods) => ({
  ...session,
  gioBatDau: periods.find((p) => p.tietHocSo === session.tietBatDau)?.startTime.slice(0, 5) ?? "",
  gioKetThuc: periods.find((p) => p.tietHocSo === session.tietKetThuc)?.endTime.slice(0, 5) ?? "",
});

const bySlot = (a: ScheduleItem, b: ScheduleItem) =>
  a.ngayTrongTuan - b.ngayTrongTuan || a.tietBatDau - b.tietBatDau || a.malh - b.malh;

export class ScheduleRepository {
  async find(filter: ScheduleFilter = {}): Promise<ScheduleItem[]> {
    if (filter.malhIn && filter.malhIn.length === 0) return [];
    try {
      const rows = await db
        .select({
          malichhoc: lichHoc.malichhoc,
          malh: lopHoc.malh,
          ngayTrongTuan: lichHoc.ngayTrongTuan,
          tietBatDau: lichHoc.tietBatDau,
          tietKetThuc: lichHoc.tietKetThuc,
          diaDiem: lichHoc.diaDiem,
          phongHoc: lichHoc.phongHoc,
          malop: lopHoc.malop,
          mahp: lopHoc.mahp,
          tenHocPhan: hocPhan.ten,
          loai: lopHoc.loai,
          hocKy: lopHoc.hocKy,
          malhLt: lopHoc.malhLt,
        })
        .from(lichHoc)
        .innerJoin(lopHoc, eq(lichHoc.malh, lopHoc.malh))
        .innerJoin(hocPhan, eq(lopHoc.mahp, hocPhan.mahp))
        .where(
          and(
            isNull(lopHoc.deletedAt),
            filter.malhIn ? inArray(lopHoc.malh, filter.malhIn) : undefined,
            filter.semester ? eq(lopHoc.hocKy, filter.semester) : undefined,
            filter.malichhoc ? eq(lichHoc.malichhoc, filter.malichhoc) : undefined
          )
        );
      if (rows.length === 0) return [];

      const [weeks, periods] = await Promise.all([
        db
          .select({ malichhoc: tuanHoc.malichhoc, tuanSo: tuanHoc.tuanSo })
          .from(tuanHoc)
          .where(inArray(tuanHoc.malichhoc, rows.map((r) => r.malichhoc)))
          .orderBy(asc(tuanHoc.tuanSo)),
        db.select().from(tietHoc),
      ]);

      return rows
        .map((r) =>
          withTimes(
            {
              ...r,
              // Cột CHAR(n) được đệm khoảng trắng
              malop: r.malop.trim(),
              mahp: r.mahp.trim(),
              loai: r.loai?.trim() ?? null,
              hocKy: r.hocKy.trim(),
              diaDiem: r.diaDiem.trim(),
              phongHoc: r.phongHoc?.trim() || null,
              tuanHoc: weeks.filter((w) => w.malichhoc === r.malichhoc).map((w) => w.tuanSo),
            },
            periods.length ? periods : DEFAULT_PERIODS
          )
        )
        .sort(bySlot);
    } catch {
      // CSDL không khả dụng
    }

    const items = await Promise.all(
      memorySessions.map(async (s) => {
        const cls = academicMemory.classes.find((c) => c.malh === s.malh && !c.deletedAt);
        if (
          !cls ||
          (filter.malhIn && !filter.malhIn.includes(s.malh)) ||
          (filter.semester && cls.hocKy !== filter.semester) ||
          (filter.malichhoc && s.malichhoc !== filter.malichhoc)
        ) {
          return null;
        }
        return withTimes(
          {
            ...s,
            tuanHoc: [...s.tuanHoc],
            malop: cls.malop,
            mahp: cls.mahp,
            tenHocPhan: cls.tenHocPhan ?? cls.mahp,
            loai: cls.loai ?? null,
            hocKy: cls.hocKy,
            malhLt: cls.malhLt ?? null,
          },
          DEFAULT_PERIODS
        );
      })
    );
    return items.filter((s): s is NonNullable<typeof s> => s !== null).sort(bySlot);
  }

  /** Ai đang ở trong các lớp này, để phát hiện trùng lịch của sinh viên. */
  async members(malhIn: number[]) {
    if (malhIn.length === 0) return { students: [] };
    try {
      return { students: await db.select().from(svLh).where(inArray(svLh.malh, malhIn)) };
    } catch {
      return { students: academicMemory.svLh.filter((x) => malhIn.includes(x.malh)) };
    }
  }

  async create(malh: number, { tuanHoc: weeks, ...data }: SessionInput): Promise<number> {
    try {
      return await db.transaction(async (tx) => {
        const [row] = await tx.insert(lichHoc).values({ malh, ...data }).returning();
        if (weeks.length) {
          await tx.insert(tuanHoc).values(weeks.map((tuanSo) => ({ malichhoc: row.malichhoc, tuanSo })));
        }
        return row.malichhoc;
      });
    } catch (err) {
      throwIfRejectedByDb(err);
    }
    memorySessions.push({ malichhoc: ++lastSessionId, malh, ...data, tuanHoc: weeks });
    return lastSessionId;
  }

  async update(malichhoc: number, { tuanHoc: weeks, ...data }: SessionInput): Promise<void> {
    try {
      await db.transaction(async (tx) => {
        await tx.update(lichHoc).set(data).where(eq(lichHoc.malichhoc, malichhoc));
        await tx.delete(tuanHoc).where(eq(tuanHoc.malichhoc, malichhoc));
        if (weeks.length) await tx.insert(tuanHoc).values(weeks.map((tuanSo) => ({ malichhoc, tuanSo })));
      });
      return;
    } catch (err) {
      throwIfRejectedByDb(err);
    }
    memorySessions = memorySessions.map((s) => (s.malichhoc === malichhoc ? { ...s, ...data, tuanHoc: weeks } : s));
  }

  /** Thay toàn bộ buổi học của một lớp trong một giao dịch. */
  async replaceForClass(malh: number, sessions: SessionInput[]): Promise<void> {
    try {
      await db.transaction(async (tx) => {
        const old = await tx.select({ id: lichHoc.malichhoc }).from(lichHoc).where(eq(lichHoc.malh, malh));
        if (old.length) {
          await tx.delete(tuanHoc).where(inArray(tuanHoc.malichhoc, old.map((o) => o.id)));
          await tx.delete(lichHoc).where(eq(lichHoc.malh, malh));
        }
        for (const { tuanHoc: weeks, ...data } of sessions) {
          const [row] = await tx.insert(lichHoc).values({ malh, ...data }).returning();
          if (weeks.length) {
            await tx.insert(tuanHoc).values(weeks.map((tuanSo) => ({ malichhoc: row.malichhoc, tuanSo })));
          }
        }
      });
      return;
    } catch (err) {
      throwIfRejectedByDb(err);
    }
    memorySessions = [
      ...memorySessions.filter((s) => s.malh !== malh),
      ...sessions.map((s) => ({ ...s, malichhoc: ++lastSessionId, malh })),
    ];
  }

  async delete(malichhoc: number): Promise<void> {
    try {
      await db.transaction(async (tx) => {
        await tx.delete(tuanHoc).where(eq(tuanHoc.malichhoc, malichhoc));
        await tx.delete(lichHoc).where(eq(lichHoc.malichhoc, malichhoc));
      });
      return;
    } catch (err) {
      throwIfRejectedByDb(err);
    }
    memorySessions = memorySessions.filter((s) => s.malichhoc !== malichhoc);
  }

  async semesters(): Promise<Semester[]> {
    try {
      const rows = await db.select().from(kyHoc).orderBy(asc(kyHoc.hocKy));
      return rows.map((r) => ({ ...r, hocKy: r.hocKy.trim() }));
    } catch {
      return memorySemesters.map((s) => ({ ...s }));
    }
  }

  async saveSemester(semester: Semester): Promise<void> {
    try {
      await db.insert(kyHoc).values(semester).onConflictDoUpdate({ target: kyHoc.hocKy, set: semester });
      return;
    } catch (err) {
      throwIfRejectedByDb(err);
    }
    const found = memorySemesters.find((s) => s.hocKy === semester.hocKy);
    if (found) Object.assign(found, semester);
    else memorySemesters.push(semester);
  }
}

export const scheduleRepository = new ScheduleRepository();
