import type { SolveRecord } from '../data/types';

/** 从刷题记录列表生成「日期 → 次数」映射表（用于热力图） */
export function countByDate(records: SolveRecord[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const r of records) {
    counts[r.date] = (counts[r.date] ?? 0) + 1;
  }
  return counts;
}
