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

/** 获取 dateKey 往前 offset 天的日期键 */
export function dateKeyBefore(dateKey: string, offset: number): string {
  const d = parseDate(dateKey);
  d.setDate(d.getDate() - offset);
  return formatDate(d);
}
