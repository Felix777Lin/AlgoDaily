export type Category = 'sorting' | 'searching' | 'dp' | 'graph' | 'tree' | 'other';

/** 一条个人刷题记录（归档条目） */
export interface SolveRecord {
  id: string;
  /** 题目名称 */
  title: string;
  /** 来源：LeetCode / 洛谷 / 书本等，自由填写 */
  source: string;
  /** 题目链接（可选） */
  url?: string;
  category: Category;
  tags: string[];
  /** 完成日期 YYYY-MM-DD */
  date: string;
  /** 我的解题笔记，Markdown + KaTeX（$...$ / $$...$$） */
  note: string;
  /** true = 独立解出；false = 看了题解；无该字段的数据源不展示该标签 */
  solved?: boolean;
  /** 外部代码文件地址（比赛仓库同步的记录按需加载，不随包打包） */
  codeUrl?: string;
}

export const CATEGORY_LABELS: Record<Category, string> = {
  sorting: '排序',
  searching: '查找',
  dp: '动态规划',
  graph: '图论',
  tree: '树',
  other: '其他',
};
