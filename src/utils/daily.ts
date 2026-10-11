import type { Problem } from '../data/types';

/** FNV-1a 字符串哈希，保证同一日期键得到确定的结果 */
function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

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

/** 解析 YYYY-MM-DD 为本地时区 Date（零点） */
export function parseDate(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * 按日期确定性选题：hash(YYYY-MM-DD) % problems.length
 * 同一天任何时刻打开，题目都相同；无需任何后端。
 */
export function pickDailyProblem(problems: Problem[], dateKey = todayKey()): Problem {
  return problems[hashString(dateKey) % problems.length];
}

/** 获取 dateKey 往前 offset 天的日期键 */
export function dateKeyBefore(dateKey: string, offset: number): string {
  const d = parseDate(dateKey);
  d.setDate(d.getDate() - offset);
  return formatDate(d);
}
