export type Category = 'sorting' | 'searching' | 'dp' | 'graph' | 'tree';

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Problem {
  /** 全局唯一 id，如 'dp-knapsack-1' */
  id: string;
  title: string;
  category: Category;
  /** 相关算法中文名，仅作标签展示 */
  algo: string;
  difficulty: Difficulty;
  tags: string[];
  /** 题面，Markdown + KaTeX（$...$ / $$...$$） */
  statement: string;
  /** 渐进式提示 */
  hints: string[];
  /** 题解，Markdown + KaTeX */
  solution: string;
}

export const CATEGORY_LABELS: Record<Category, string> = {
  sorting: '排序',
  searching: '查找',
  dp: '动态规划',
  graph: '图论',
  tree: '树',
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: '简单',
  medium: '中等',
  hard: '困难',
};

export const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  easy: 'green',
  medium: 'orange',
  hard: 'red',
};
