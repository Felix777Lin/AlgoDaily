import { formatDate, parseDate, todayKey } from './daily';

const STORAGE_KEY = 'algodaily-checkins';

/** 读取全部打卡日期（YYYY-MM-DD 列表） */
export function getCheckins(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(list)
      ? list.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

function saveCheckins(dates: string[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...new Set(dates)].sort()));
}

export function isCheckedIn(dateKey: string): boolean {
  return getCheckins().includes(dateKey);
}

export function checkIn(dateKey: string): void {
  saveCheckins([...getCheckins(), dateKey]);
}

export function uncheckIn(dateKey: string): void {
  saveCheckins(getCheckins().filter((d) => d !== dateKey));
}

export interface CheckinStats {
  /** 累计打卡天数 */
  total: number;
  /** 当前连续打卡天数（今天未打卡则从昨天起算，不断签） */
  streak: number;
  /** 历史最长连续天数 */
  bestStreak: number;
}

export function getCheckinStats(today = todayKey()): CheckinStats {
  const days = new Set(getCheckins());
  const oneDay = 24 * 60 * 60 * 1000;

  // 当前连击：今天没打卡则从昨天开始往前数
  let streak = 0;
  const cursor = parseDate(today);
  if (!days.has(formatDate(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (days.has(formatDate(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  // 历史最长连击：排序后扫描相邻日期
  const sorted = [...days].sort();
  let best = 0;
  let cur = 0;
  let prevTime: number | null = null;
  for (const key of sorted) {
    const time = parseDate(key).getTime();
    cur = prevTime !== null && time - prevTime === oneDay ? cur + 1 : 1;
    best = Math.max(best, cur);
    prevTime = time;
  }

  return { total: days.size, streak, bestStreak: best };
}
