/**
 * 刷题记录的页面级状态。
 * 静态站点：数据在构建期从 src/data/records/*.md 读入，不存在异步加载与写操作。
 */
import { RECORDS } from '../data/records';

export function useRecords() {
  return { records: RECORDS, loading: false, error: null };
}
