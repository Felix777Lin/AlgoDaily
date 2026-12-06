// 刷题记录数据层：构建期把同步脚本生成的元数据打包进前端，静态站点无需后端。

import { DAILY_RECORDS } from './generated/daily-records';
import type { SolveRecord } from './types';

/** 全部刷题记录：日常刷题仓库同步记录，按日期倒序、同日期按标题排序 */
export const RECORDS: SolveRecord[] = [...DAILY_RECORDS].sort((a, b) => {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  return a.title.localeCompare(b.title);
});
