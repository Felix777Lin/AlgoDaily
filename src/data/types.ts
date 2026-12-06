export type Category = 'sorting' | 'searching' | 'dp' | 'graph' | 'tree' | 'other';

export type Difficulty = 'easy' | 'medium' | 'hard';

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
  /** 是否存在题解（题解在按月份拆分的分片中，打开时加载） */
  hasNote?: boolean;
  /** true = 独立解出；false = 看了题解；无该字段的数据源不展示该标签 */
  solved?: boolean;
  /** 题目难度；题解未标注时不展示该标签 */
  difficulty?: Difficulty;
  /** 难度原始值（如 Codeforces 评分 800）；提供时优先用它作为标签文字 */
  difficultyLabel?: string;
}

/** 一个专题题单：标题 + Markdown 正文（来自数据源仓库 题单/ 目录） */
export interface ProblemList {
  id: string;
  title: string;
  content: string;
}

export const CATEGORY_LABELS: Record<Category, string> = {
  sorting: '排序',
  searching: '查找',
  dp: '动态规划',
  graph: '图论',
  tree: '树',
  other: '其他',
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: '简单',
  medium: '中等',
  hard: '困难',
};

export type DifficultyTone = 'gray' | 'green' | 'gold' | 'blue' | 'purple' | 'orange' | 'red';

/** 难度展示色：数值评分按分段取色，命名难度回退到三档语义色；色值定义见 global.css，随主题切换 */
export const DIFFICULTY_TONE_COLORS: Record<DifficultyTone, string> = {
  gray: 'var(--color-tone-gray)',
  green: 'var(--color-tone-green)',
  gold: 'var(--color-tone-gold)',
  blue: 'var(--color-tone-blue)',
  purple: 'var(--color-tone-purple)',
  orange: 'var(--color-tone-orange)',
  red: 'var(--color-tone-red)',
};

export function difficultyTone(
  record: Pick<SolveRecord, 'difficulty' | 'difficultyLabel'>,
): DifficultyTone {
  const rating = Number(record.difficultyLabel);
  if (Number.isFinite(rating) && rating > 0) {
    if (rating < 1200) return 'gray';
    if (rating < 1500) return 'green';
    if (rating < 1800) return 'blue';
    if (rating < 2100) return 'purple';
    if (rating < 2400) return 'orange';
    return 'red';
  }
  if (record.difficulty === 'easy') return 'green';
  if (record.difficulty === 'medium') return 'gold';
  if (record.difficulty === 'hard') return 'red';
  return 'gray';
}
