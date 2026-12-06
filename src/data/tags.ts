import type { SolveRecord } from './types';
import { RECORDS } from './records';

/**
 * 常见算法与数据结构标签：作为全站标签体系的占位，
 * 即使暂时没有对应题目也展示，计数为 0。
 */
export const COMMON_TAGS: string[] = [
  // 算法
  '排序',
  '二分',
  '双指针',
  '滑动窗口',
  '前缀和',
  '差分',
  '贪心',
  '动态规划',
  '回溯',
  '分治',
  'BFS',
  'DFS',
  '图论',
  '最短路',
  '拓扑排序',
  '并查集',
  '位运算',
  '数学',
  '构造',
  '模拟',
  '字符串',
  '哈希表',
  // 数据结构
  '数组',
  '链表',
  '栈',
  '队列',
  '堆',
  '树',
  '线段树',
  'Trie',
];

export interface TagStat {
  name: string;
  count: number;
}

export interface TagStats {
  list: TagStat[];
  total: number;
  /** 所有标签的使用次数合计 */
  usage: number;
}

/**
 * 全站统一的标签统计：
 * 有记录的标签按使用次数降序，未使用的常见标签排在最后（count = 0），同次数按名称排序。
 */
export function getTagStats(records: SolveRecord[] = RECORDS): TagStats {
  const counts = new Map<string, number>();
  for (const record of records) {
    for (const raw of new Set(record.tags)) {
      const name = raw.trim();
      if (!name) continue;
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
  }
  for (const tag of COMMON_TAGS) {
    if (!counts.has(tag)) counts.set(tag, 0);
  }
  const list = [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));
  return {
    list,
    total: list.length,
    usage: list.reduce((sum, item) => sum + item.count, 0),
  };
}

/** 全部标签名（含占位标签），供筛选下拉等只需要名称的场景使用 */
export function getAllTagNames(records: SolveRecord[] = RECORDS): string[] {
  return getTagStats(records).list.map((item) => item.name);
}
