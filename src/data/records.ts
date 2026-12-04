// 刷题记录数据层：构建期把 records/*.md 打包进前端，静态站点无需后端；
// 另合并 scripts/sync-daily.mjs 从仓库 Daily_Problems 生成的元数据（代码按需加载）。

import { DAILY_RECORDS } from './generated/daily-records';
import type { Category, SolveRecord } from './types';

/**
 * Vite 在构建期把所有记录 Markdown 当作原始文本打进包里。
 * 新增记录 = 在 src/data/records/ 下新增一个 md 文件，然后提交推送。
 */
const files = import.meta.glob('./records/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const CATEGORIES: Category[] = ['sorting', 'searching', 'dp', 'graph', 'tree', 'other'];

/** 去掉 YAML 值两侧成对的引号（"D" → D；'CF Gym 1' → CF Gym 1），无引号时原样返回 */
function unquote(value: string): string {
  const v = value.trim();
  if (v.length >= 2 && (v[0] === '"' || v[0] === "'") && v[v.length - 1] === v[0]) {
    return v.slice(1, -1);
  }
  return v;
}

/** 标签支持 `[a, b]` 与 `a, b` 两种写法，中英文逗号均可 */
function parseTags(raw: string | undefined): string[] {
  if (!raw) return [];
  const inner = raw.trim().replace(/^\[/, '').replace(/\]$/, '');
  return inner
    .split(/[,，]/)
    .map((t) => unquote(t))
    .filter(Boolean);
}

/** 解析 frontmatter（--- 包裹的 key: value 头部）+ 正文（正文即笔记/题解） */
function parseRecord(raw: string, fallbackId: string): SolveRecord {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const meta: Record<string, string> = {};
  let body = raw;
  if (match) {
    for (const line of match[1].split(/\r?\n/)) {
      const i = line.indexOf(':');
      if (i > 0) meta[line.slice(0, i).trim()] = unquote(line.slice(i + 1));
    }
    body = match[2];
  }

  const category = CATEGORIES.includes(meta.category as Category)
    ? (meta.category as Category)
    : 'other';

  return {
    id: meta.id ?? fallbackId,
    title: meta.title ?? fallbackId,
    source: meta.source ?? '',
    url: meta.url || undefined,
    category,
    tags: parseTags(meta.tags),
    date: meta.date ?? '',
    note: body.trim(),
    // solved 缺省视为独立解出，显式写 false 才是看了题解
    solved: meta.solved !== 'false',
  };
}

/** 手写记录（src/data/records/*.md） */
const MANUAL_RECORDS: SolveRecord[] = Object.entries(files).map(([path, raw]) =>
  parseRecord(raw, path.match(/\/([^/]+)\.md$/)?.[1] ?? path),
);

/** 全部刷题记录：手写记录 + 日常刷题仓库同步记录，按日期倒序、同日期按标题排序 */
export const RECORDS: SolveRecord[] = [...MANUAL_RECORDS, ...DAILY_RECORDS].sort((a, b) => {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  return a.title.localeCompare(b.title);
});

