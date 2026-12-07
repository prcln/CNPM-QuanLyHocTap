import { gradeRepository, GradeItem } from "../repositories/grade.repository.js";

export function computeHustScore(diemQtStr: string | null, diemCkStr: string | null, trongsoQtStr: string | null = "0.40") {
  const qt = Math.max(0, Math.min(10, Number(diemQtStr) || 0));
  const ck = Math.max(0, Math.min(10, Number(diemCkStr) || 0));
  const wQt = Math.max(0, Math.min(1, Number(trongsoQtStr) || 0.40));
  const wCk = Math.round((1 - wQt) * 100) / 100;

  const raw10 = qt * wQt + ck * wCk;
  const diemHpSo = Math.round(raw10 * 10) / 10;

  let diemChu = "F";
  let diemHp4 = 0.0;

  if (ck < 3.0) {
    diemChu = "F";
    diemHp4 = 0.0;
  } else if (diemHpSo >= 9.0) {
    diemChu = "A+";
    diemHp4 = 4.0;
  } else if (diemHpSo >= 8.5) {
    diemChu = "A";
    diemHp4 = 3.7;
  } else if (diemHpSo >= 8.0) {
    diemChu = "B+";
    diemHp4 = 3.5;
  } else if (diemHpSo >= 7.0) {
    diemChu = "B";
    diemHp4 = 3.0;
  } else if (diemHpSo >= 6.5) {
    diemChu = "C+";
    diemHp4 = 2.5;
  } else if (diemHpSo >= 5.5) {
    diemChu = "C";
    diemHp4 = 2.0;
  } else if (diemHpSo >= 5.0) {
    diemChu = "D+";
    diemHp4 = 1.5;
  } else if (diemHpSo >= 4.0) {
    diemChu = "D";
    diemHp4 = 1.0;
  }

  return { diemHpSo, diemHp4, diemChu };
}

export interface HypotheticalGradeInput {
  malh?: number;
  mahp?: string;
  tenHocPhan?: string;
  hocKy?: string;
  tinChi?: number;
  trongsoQt?: number;
  diemQt: number;
  diemCk: number;
  included?: boolean;
  isCustom?: boolean;
}

export class GradeService {
  async getStudentGrades(masv: number, malh?: number) {
    const list = await gradeRepository.getGradesByStudent(masv, malh);
    return list.map((g) => {
      const calc = computeHustScore(g.diemQt, g.diemCk, g.trongsoQt);
      return {
        ...g,
        diemQt: g.diemQt ? Number(g.diemQt) : null,
        diemCk: g.diemCk ? Number(g.diemCk) : null,
        diemHpSo: calc.diemHpSo,
        diemHp4: calc.diemHp4,
        diemChu: calc.diemChu,
      };
    });
  }

  async simulateStudentGrades(
    masv: number,
    payload: {
      semester?: string;
      hypotheticalGrades?: HypotheticalGradeInput[];
    }
  ) {
    // Read-only fetch: strictly never persists hypothetical changes to DB or memory store
    const realGrades = await gradeRepository.getGradesByStudent(masv);
    const overrides = payload.hypotheticalGrades || [];
    const selectedSemester = payload.semester && payload.semester !== "all" ? payload.semester : undefined;

    const getStanding = (gpa4: number) => {
      if (gpa4 >= 3.6) return "Xuất sắc";
      if (gpa4 >= 3.2) return "Giỏi";
      if (gpa4 >= 2.5) return "Khá";
      if (gpa4 >= 2.0) return "Trung bình";
      return "Yếu";
    };

    const computeAggregate = (
      items: Array<{ credits: number; diemHpSo: number; diemHp4: number; diemCk: number; hocKy: string }>,
      semFilter?: string
    ) => {
      const scoped = semFilter ? items.filter((item) => item.hocKy === semFilter) : items;
      let totalCredits = 0;
      let passedCredits = 0;
      let weighted10 = 0;
      let weighted4 = 0;

      for (const item of scoped) {
        const c = Math.max(0, Number(item.credits) || 0);
        if (c <= 0) continue;
        totalCredits += c;
        weighted10 += item.diemHpSo * c;
        weighted4 += item.diemHp4 * c;
        if (item.diemHpSo >= 4.0 && item.diemCk >= 3.0) {
          passedCredits += c;
        }
      }

      const avg10 = totalCredits > 0 ? Math.round((weighted10 / totalCredits) * 100) / 100 : 0;
      const avg4 = totalCredits > 0 ? Math.round((weighted4 / totalCredits) * 100) / 100 : 0;
      return { totalCredits, passedCredits, avg10, avg4, standing: getStanding(avg4) };
    };

    const actualItems = realGrades.map((g) => {
      const calc = computeHustScore(g.diemQt, g.diemCk, g.trongsoQt);
      return {
        malh: g.malh,
        mahp: g.mahp || "",
        tenHocPhan: g.tenHocPhan || "",
        hocKy: g.hocKy || "20261",
        credits: Number(g.tinChi || 3),
        diemQt: Number(g.diemQt || 0),
        diemCk: Number(g.diemCk || 0),
        trongsoQt: Number(g.trongsoQt || 0.4),
        diemHpSo: calc.diemHpSo,
        diemHp4: calc.diemHp4,
        diemChu: calc.diemChu,
      };
    });

    const simulatedItems: Array<{
      malh?: number;
      mahp: string;
      tenHocPhan: string;
      hocKy: string;
      credits: number;
      diemQt: number;
      diemCk: number;
      trongsoQt: number;
      diemHpSo: number;
      diemHp4: number;
      diemChu: string;
      isModified: boolean;
      isCustom: boolean;
    }> = [];

    for (const base of actualItems) {
      const ov = overrides.find(
        (o) => !o.isCustom && ((o.malh !== undefined && Number(o.malh) === base.malh) || (o.mahp && o.mahp === base.mahp))
      );
      if (ov && ov.included === false) {
        continue;
      }
      if (ov) {
        const wQt = ov.trongsoQt !== undefined ? ov.trongsoQt : base.trongsoQt;
        const calc = computeHustScore(String(ov.diemQt), String(ov.diemCk), String(wQt));
        simulatedItems.push({
          ...base,
          credits: ov.tinChi !== undefined ? Number(ov.tinChi) : base.credits,
          diemQt: Number(ov.diemQt),
          diemCk: Number(ov.diemCk),
          trongsoQt: Number(wQt),
          diemHpSo: calc.diemHpSo,
          diemHp4: calc.diemHp4,
          diemChu: calc.diemChu,
          isModified: true,
          isCustom: false,
        });
      } else {
        simulatedItems.push({
          ...base,
          isModified: false,
          isCustom: false,
        });
      }
    }

    for (const custom of overrides.filter((o) => o.isCustom && o.included !== false)) {
      const wQt = custom.trongsoQt !== undefined ? custom.trongsoQt : 0.4;
      const calc = computeHustScore(String(custom.diemQt), String(custom.diemCk), String(wQt));
      simulatedItems.push({
        mahp: custom.mahp || "CUSTOM",
        tenHocPhan: custom.tenHocPhan || "Học phần giả định",
        hocKy: custom.hocKy || selectedSemester || "20261",
        credits: Number(custom.tinChi || 3),
        diemQt: Number(custom.diemQt || 0),
        diemCk: Number(custom.diemCk || 0),
        trongsoQt: Number(wQt),
        diemHpSo: calc.diemHpSo,
        diemHp4: calc.diemHp4,
        diemChu: calc.diemChu,
        isModified: true,
        isCustom: true,
      });
    }

    const actualGpa = computeAggregate(actualItems, selectedSemester);
    const simulatedGpa = computeAggregate(simulatedItems, selectedSemester);
    const actualCpa = computeAggregate(actualItems);
    const simulatedCpa = computeAggregate(simulatedItems);

    return {
      persisted: false,
      semester: selectedSemester || "all",
      gpa: {
        actual4: actualGpa.avg4,
        simulated4: simulatedGpa.avg4,
        delta4: Math.round((simulatedGpa.avg4 - actualGpa.avg4) * 100) / 100,
        actual10: actualGpa.avg10,
        simulated10: simulatedGpa.avg10,
        delta10: Math.round((simulatedGpa.avg10 - actualGpa.avg10) * 100) / 100,
        credits: simulatedGpa.totalCredits,
      },
      cpa: {
        actual4: actualCpa.avg4,
        simulated4: simulatedCpa.avg4,
        delta4: Math.round((simulatedCpa.avg4 - actualCpa.avg4) * 100) / 100,
        actual10: actualCpa.avg10,
        simulated10: simulatedCpa.avg10,
        delta10: Math.round((simulatedCpa.avg10 - actualCpa.avg10) * 100) / 100,
        actualPassedCredits: actualCpa.passedCredits,
        simulatedPassedCredits: simulatedCpa.passedCredits,
        actualStanding: actualCpa.standing,
        simulatedStanding: simulatedCpa.standing,
      },
      items: simulatedItems,
    };
  }

  async getClassGrades(malh: number) {
    const list = await gradeRepository.getGradesByClass(malh);
    return list.map((g) => {
      const calc = computeHustScore(g.diemQt, g.diemCk, g.trongsoQt);
      return {
        ...g,
        diemQt: g.diemQt ? Number(g.diemQt) : null,
        diemCk: g.diemCk ? Number(g.diemCk) : null,
        diemHpSo: calc.diemHpSo,
        diemHp4: calc.diemHp4,
        diemChu: calc.diemChu,
      };
    });
  }

  async getStudentGradeInClass(malh: number, masv: number) {
    const g = await gradeRepository.getGradeByClassAndStudent(malh, masv);
    if (!g) return null;
    const calc = computeHustScore(g.diemQt, g.diemCk, g.trongsoQt);
    return {
      ...g,
      diemQt: g.diemQt ? Number(g.diemQt) : null,
      diemCk: g.diemCk ? Number(g.diemCk) : null,
      diemHpSo: calc.diemHpSo,
      diemHp4: calc.diemHp4,
      diemChu: calc.diemChu,
    };
  }

  async upsertGrade(data: { masv: number; malh: number; diemQt?: number; diemCk?: number }) {
    const res = await gradeRepository.upsertGrade(data);
    const calc = computeHustScore(res.diemQt, res.diemCk, res.trongsoQt);
    return {
      ...res,
      diemQt: res.diemQt ? Number(res.diemQt) : null,
      diemCk: res.diemCk ? Number(res.diemCk) : null,
      diemHpSo: calc.diemHpSo,
      diemHp4: calc.diemHp4,
      diemChu: calc.diemChu,
    };
  }

  async deleteGrade(malh: number, masv: number) {
    return gradeRepository.deleteGrade(malh, masv);
  }
}

export const gradeService = new GradeService();

