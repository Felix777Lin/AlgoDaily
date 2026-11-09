// 题库模块：加载 + 解析 + 查询 + 每日选题，题面页与今日挑战页共用

export interface ProblemMeta {
  id: string;
  number: string;
  source: string;
  index: string;
  title: string;
  timeLimit: string;
  memoryLimit: string;
  body: string;
  // --- CF 增强字段（problems.md frontmatter 解析）---
  date?: string;         // YYYY-MM-DD，每日两题对应日期
  difficulty?: string;   // easy / medium / hard
  url?: string;          // CF 原题链接
  hint?: string;         // 英文提示
  isGym?: boolean;       // 是否 Gym 题目
}

// Vite 把题面目录所有 md 以原始文本打进包里（新增题面文件即自动入库）
const files = import.meta.glob('./problems/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

/** 去掉 YAML 值两侧成对的引号（"D" → D；'CF Gym 1' → CF Gym 1），无引号或不成对时原样返回 */
function unquote(value: string): string {
  const v = value.trim();
  if (v.length >= 2 && (v[0] === '"' || v[0] === "'") && v[v.length - 1] === v[0]) {
    return v.slice(1, -1);
  }
  return v;
}

/** 解析 frontmatter（--- 包裹的 key: value 头部）+ 正文 */
function parseProblem(raw: string, fallbackId: string): ProblemMeta {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const meta: Record<string, string> = {};
  let body = raw;
  if (match) {
    for (const line of match[1].split(/\r?\n/)) {
      const i = line.indexOf(':');
      // 导入的 Codeforces 题面值带双引号（如 index: "D"），必须去引号，否则页面直接显示引号
      if (i > 0) meta[line.slice(0, i).trim()] = unquote(line.slice(i + 1));
    }
    body = match[2];
  }
  return {
    id: meta.id ?? fallbackId,
    number: meta.number ?? '',
    source: meta.source ?? '',
    index: meta.index ?? '',
    title: meta.title ?? fallbackId,
    timeLimit: meta.time_limit ?? meta.timeLimit ?? '',
    memoryLimit: meta.memory_limit ?? meta.memoryLimit ?? '',
    body: body.trim(),
    // 新增 CF 字段（无 frontmatter 时 undefined，不影响旧题面）
    date: meta.date || undefined,
    difficulty: meta.difficulty || undefined,
    url: meta.url || undefined,
    hint: meta.hint || undefined,
    isGym: meta.is_gym === 'true',
  };
}

/** 全部题面，按 id 排序保证顺序稳定（选题结果可复现的前提） */
export const PROBLEMS: ProblemMeta[] = Object.entries(files)
  .map(([path, raw]) => parseProblem(raw, path.match(/\/([^/]+)\.md$/)?.[1] ?? path))
  .sort((a, b) => a.id.localeCompare(b.id));

export function getProblemById(id: string | undefined): ProblemMeta | null {
  if (!id) return null;
  return PROBLEMS.find((p) => p.id === id) ?? null;
}

/**
 * 按日期哈希确定性选题：同一日期永远选中同一题，与访问时间无关。
 * 哈希用简单的 31 进制滚动（足够分散、无依赖、结果可复现）。
 */
export function pickDailyProblem(dateKey: string): ProblemMeta | null {
  if (PROBLEMS.length === 0) return null;
  // 首页「查看题面」必须能读到正文：只从正文完整的题目里选。
  // 导入的题面可能只有 frontmatter（正文待补），全部齐全时会退回到全量，
  // 此时详情页会给出「题面待收录」提示与前往原题的入口。
  const ready = PROBLEMS.filter((p) => p.body.trim().length > 0);
  const pool = ready.length > 0 ? ready : PROBLEMS;
  let hash = 0;
  for (const ch of dateKey) {
    hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  }
  return pool[hash % pool.length];
}
