import { addDays, todayKey } from './daily';

export interface CheckinStats {
  /** 累计打卡天数 */
  total: number;
  /** 当前连续打卡天数（今天未打卡则从昨天起算，不断签） */
  streak: number;
  /** 历史最长连续天数 */
  bestStreak: number;
}

/**
 * 从打卡日期列表（YYYY-MM-DD）计算统计。
 * 纯函数：数据来源（数据库 API）由调用方提供，本模块不做任何存储。
 * 全部用日期键运算，不受时区/DST 影响。
 */
export function computeCheckinStats(
  checkins: string[],
  today = todayKey(),
): CheckinStats {
  const days = new Set(checkins);

  // 当前连击：今天没打卡则从昨天开始往前数
  let streak = 0;
  let cursor = today;
  if (!days.has(cursor)) {
    cursor = addDays(cursor, -1);
  }
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  // 历史最长连击：排序后扫描，相邻判定用「前一天」日期键相等
  const sorted = [...days].sort();
  let best = 0;
  let cur = 0;
  let prev: string | null = null;
  for (const key of sorted) {
    cur = prev !== null && addDays(prev, 1) === key ? cur + 1 : 1;
    best = Math.max(best, cur);
    prev = key;
  }

  return { total: days.size, streak, bestStreak: best };
}
