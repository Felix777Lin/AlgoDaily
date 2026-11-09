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

/** 今天的中文展示格式：2026 年 10 月 12 日 · 星期一 */
export function todayCn(): string {
  const d = new Date();
  const weekday = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日 · 星期${weekday}`;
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
