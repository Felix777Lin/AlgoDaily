import type { Problem } from './types';

/**
 * 题库数据。
 *
 * 题目来源后续补充——新题目按下方示例题的字段结构添加到 problems 数组即可：
 * - statement / hints / solution 均为 Markdown 字符串，支持 KaTeX 公式
 *   （行内公式 $...$，独立公式 $$...$$；含反斜杠的字符串请用 String.raw 包裹）
 * - category 取值见 types.ts 的 CATEGORY_LABELS
 * - difficulty 取值：'easy' | 'medium' | 'hard'
 */
export const problems: Problem[] = [
  {
    id: 'example-merge',
    title: '示例题目：合并有序数组',
    category: 'sorting',
    algo: '归并排序',
    difficulty: 'easy',
    tags: ['双指针', '分治'],
    statement: String.raw`## 题目描述

这是一道**示例题**，用于展示题目格式。给定两个已按升序排列的数组 $A$（长度 $n$）与 $B$（长度 $m$），用双指针把它们合并为一个升序数组。

## 输入格式

第一行两个整数 $n, m$；第二行数组 $A$；第三行数组 $B$。

## 输出格式

输出合并后的升序数组。

## 样例

输入：

    3 4
    1 4 9
    2 3 3 10

输出：

    1 2 3 3 4 9 10`,
    hints: [
      '维护两个指针分别指向 A、B 的当前待比较位置，每次取较小者放入结果并移动对应指针。',
      '一侧取完后，另一侧剩余元素可以整段追加。',
    ],
    solution: String.raw`## 思路

双指针归并：每一步输出的都是两侧剩余元素中的最小值，因此结果保持升序。

## 复杂度

- 时间复杂度 $O(n + m)$。
- 空间复杂度 $O(n + m)$。`,
  },
];
