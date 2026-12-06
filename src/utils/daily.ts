/** 格式化日期为 YYYY-MM-DD（本地时区） */
export function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** 今天的日期键 */
export function todayKey(): string {
  return formatDate(new Date());
}

export const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

export const MONTH_NAMES = [
  '1月', '2月', '3月', '4月', '5月', '6月',
  '7月', '8月', '9月', '10月', '11月', '12月',
];

/**
 * 按固定 UTC+8 格式化北京时间（与访问者本地时区无关）：
 * 2026年12月5日 星期六 15:30:45 北京时间
 */
export function formatBeijingNow(now: Date): string {
  const bj = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  const date = `${bj.getUTCFullYear()}年${bj.getUTCMonth() + 1}月${bj.getUTCDate()}日 星期${WEEKDAYS[bj.getUTCDay()]}`;
  const time = `${pad(bj.getUTCHours())}:${pad(bj.getUTCMinutes())}:${pad(bj.getUTCSeconds())}`;
  return `${date} ${time} 北京时间`;
}

/** 解析 YYYY-MM-DD 为本地时区 Date（零点） */
export function parseDate(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** 获取 dateKey 往后 n 天的日期键（n 可为负） */
export function addDays(dateKey: string, n: number): string {
  const d = parseDate(dateKey);
  d.setDate(d.getDate() + n);
  return formatDate(d);
}

/** YYYY-MM → 「2026 年 12 月」 */
export function monthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return `${y} 年 ${m} 月`;
}

/** YYYY-MM-DD → 「2026年12月4日」 */
export function fullDate(dateKey: string): string {
  const d = parseDate(dateKey);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

/** YYYY-MM-DD → 「12月4日 · 星期三」 */
export function dayLabel(dateKey: string): string {
  const d = parseDate(dateKey);
  return `${d.getMonth() + 1}月${d.getDate()}日 · 星期${WEEKDAYS[d.getDay()]}`;
}
