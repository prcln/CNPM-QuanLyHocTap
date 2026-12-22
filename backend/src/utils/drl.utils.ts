import { DRL_CRITERIA } from "../data/drlCriteria.js";

export const DRL_MAX_TOTAL = 100;

const RULES = new Map(
  DRL_CRITERIA.flatMap((section) => section.groups.flatMap((group) => group.rules)).map((rule) => [rule.id, rule])
);

export const findRule = (id: number) => RULES.get(id);

/** Mã tiêu chí không tồn tại là lỗi dữ liệu: báo ngay thay vì đoán. */
export function getRule(id: number) {
  const rule = RULES.get(id);
  if (!rule) throw new Error(`Mã tiêu chí ĐRL không tồn tại: ${id}`);
  return rule;
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/**
 * Tính điểm từ tập tiêu chí đã đạt.
 * Mỗi tiêu chí chỉ tính một lần, sau đó áp trần theo nhóm, phần và tổng 100 điểm.
 */
export function scoreRules(ruleIds: Iterable<number>) {
  const earned = new Set(ruleIds);
  const sections = DRL_CRITERIA.map((section) => {
    const groups = section.groups.map((group) =>
      Math.min(group.maxPoints, sum(group.rules.filter((r) => earned.has(r.id)).map((r) => r.maxPoints)))
    );
    return Math.min(section.maxPoints, sum(groups));
  });
  return { sections, total: Math.min(DRL_MAX_TOTAL, sum(sections)) };
}

/** Số điểm tổng tăng thêm nếu đạt thêm các tiêu chí này (0 nếu đã đạt hoặc đã chạm trần). */
export function gainFrom(current: Iterable<number>, additional: number[]): number {
  const base = [...current];
  return scoreRules([...base, ...additional]).total - scoreRules(base).total;
}

export const DRL_RANKS = [
  { name: "Xuất sắc", min: 90 },
  { name: "Tốt", min: 80 },
  { name: "Khá", min: 65 },
  { name: "Trung bình", min: 50 },
  { name: "Yếu", min: 35 },
  { name: "Kém", min: 0 },
] as const;

export function classifyDrl(total: number) {
  const index = DRL_RANKS.findIndex((rank) => total >= rank.min);
  const next = index > 0 ? DRL_RANKS[index - 1] : null;
  return {
    rank: DRL_RANKS[index].name,
    nextRankName: next?.name ?? null,
    nextRankTarget: next?.min ?? DRL_MAX_TOTAL,
  };
}
