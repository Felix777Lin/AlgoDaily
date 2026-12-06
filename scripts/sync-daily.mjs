#!/usr/bin/env node
/**
 * 从 GitHub 仓库（默认 Felix777Lin/Aigorithm-Contest）同步 Daily_Problems：
 *   1. 克隆/更新到 .contest-cache（已 gitignore，不提交）
 *   2. 按目录结构解析 Daily_Problems/<年>/<月>/<YYYYMMDD>/*.cpp，
 *      并依据文件名识别 AtCoder / Codeforces / 洛谷
 *   3. 读取同名 .md 题解作为记录笔记；无同名文件时，从 YYYYMMDD_Solution.md 按题目标题分段匹配
 *   4. 生成 src/data/generated/daily-records.ts（记录元数据 + 题解笔记）
 *   5. 读取 题单/<专题>/*.md，生成 src/data/generated/problem-lists.ts（题单）
 *
 * 日期直接取日期文件夹名（如 20261204 → 2026-12-04），不再依赖提交时间。
 * 始终从 GitHub 远程仓库同步，不读取本地数据源。
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO_URL = process.env.CONTEST_REPO ?? 'https://github.com/Felix777Lin/Aigorithm-Contest.git';
const REPO_BRANCH = process.env.CONTEST_BRANCH ?? 'main';
const CACHE = path.join(ROOT, '.contest-cache');
const OUT_DATA = path.join(ROOT, 'src', 'data', 'generated', 'daily-records.ts');
const OUT_LISTS = path.join(ROOT, 'src', 'data', 'generated', 'problem-lists.ts');
const NOTES_DIR = path.join(ROOT, 'src', 'data', 'generated', 'notes');
// 网络不可用时可用 --offline 直接读取已有缓存
const OFFLINE = process.argv.includes('--offline') || process.env.CONTEST_OFFLINE === '1';

const CATEGORIES = new Set(['sorting', 'searching', 'dp', 'graph', 'tree', 'other']);
/** 题解 frontmatter 中的 difficulty 写法 → 站点难度值 */
const DIFFICULTIES = new Map([
  ['easy', 'easy'],
  ['简单', 'easy'],
  ['medium', 'medium'],
  ['中等', 'medium'],
  ['hard', 'hard'],
  ['困难', 'hard'],
]);

/** 去掉 YAML 值两侧成对的引号 */
function unquote(value) {
  const v = value.trim();
  if (v.length >= 2 && (v[0] === '"' || v[0] === "'") && v[v.length - 1] === v[0]) {
    return v.slice(1, -1);
  }
  return v;
}

/** 难度写法 → 站点难度值：支持中文/英文等级与数值评分（如 Codeforces 800） */
function parseDifficulty(value) {
  const text = (value ?? '').trim();
  const named = DIFFICULTIES.get(text.toLowerCase());
  if (named) return { difficulty: named };
  const rating = Number.parseInt(text, 10);
  if (Number.isFinite(rating) && rating > 0) {
    return {
      difficulty: rating < 1200 ? 'easy' : rating <= 1800 ? 'medium' : 'hard',
      difficultyLabel: String(rating),
    };
  }
  return {};
}

/** 解析 `key: value` 行（支持中文键名），返回小写键的对象 */
function parseMetaLines(content) {
  const meta = {};
  for (const line of content.split(/\r?\n/)) {
    const m = line.match(/^([\w\u4e00-\u9fa5]+)\s*:\s*(.*)$/);
    if (m) meta[m[1].toLowerCase()] = unquote(m[2]);
  }
  return meta;
}

/** 标签支持 `[模拟, 贪心]` / `模拟, 贪心`，中英文逗号与顿号均可 */
function parseTags(value) {
  if (!value) return [];
  const inner = value.trim().replace(/^\[/, '').replace(/\]$/, '');
  return [...new Set(inner.split(/[,，、]/).map(unquote).filter(Boolean))];
}

/**
 * 拆出题解中的元数据，正文写入 note，difficulty / tags / category 单独返回。
 * 支持两种写法（元数据不会渲染进正文）：
 *   1. 顶部 frontmatter：--- ... ---
 *   2. 任意位置的 meta 代码块（通常放题解开头）：
 *      ```meta
 *      difficulty: 中等
 *      tags: 模拟, 贪心
 *      category: dp
 *      ```
 */
function parseSolution(raw) {
  let body = raw;
  let meta = {};

  const top = body.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (top) {
    meta = { ...meta, ...parseMetaLines(top[1]) };
    body = body.slice(top[0].length);
  }

  // 匹配任意位置的独立 ```meta 块；内容不允许跨过其他代码围栏，避免吞掉后面的题解
  const block = body.match(/(?:^|\r?\n)[ \t]*```meta[ \t]*\r?\n((?:(?!```)[\s\S])*?)\r?\n[ \t]*```[ \t]*(?=\r?\n|$)/i);
  if (block) {
    meta = { ...meta, ...parseMetaLines(block[1]) };
    body = body.slice(0, block.index) + body.slice(block.index + block[0].length);
  }

  return {
    note: body.trim(),
    ...parseDifficulty(meta.difficulty ?? meta['难度']),
    tags: parseTags(meta.tags ?? meta['标签'] ?? meta['算法']),
    category: String(meta.category ?? meta['分类'] ?? '').trim().toLowerCase(),
  };
}

/** 从题解首行提取题目名称：## Codeforces-469A-I Wanna Be the Guy → I Wanna Be the Guy */
function extractProblemName(note, base) {
  const firstLine = note.split(/\r?\n/).find((line) => line.trim());
  if (!firstLine) return base;
  const heading = firstLine.replace(/^#+\s*/, '').trim();
  const index = heading.indexOf(base);
  if (index >= 0) {
    const name = heading.slice(index + base.length).replace(/^[\s/\-–—:：]+/, '').trim();
    if (name) return name;
  }
  return heading || base;
}

/** 常见题解章节标题：这些不应被当作题目名称从正文中移除 */
const SECTION_HEADINGS =
  /^(题解|题意|题目|题面|题目描述|输入格式|输出格式|样例|样例解释|数据范围|提示|思路|解法|分析|证明|实现|代码|ac\s*代码|复杂度|总结)$/i;

/** 去掉题解首行的题目标题，标题已作为卡片标题，避免正文重复（保留「题意」「思路」等章节标题） */
function stripLeadingHeading(note) {
  const lines = note.split(/\r?\n/);
  const first = lines.findIndex((line) => line.trim());
  if (first < 0) return note;
  const line = lines[first].trim();
  if (!/^#{1,6}\s+/.test(line)) return note;
  const heading = line.replace(/^#{1,6}\s+/, '').trim();
  if (SECTION_HEADINGS.test(heading)) return note;
  lines.splice(first, 1);
  return lines.join('\n').trim();
}

/** 题单 Markdown：首个一级标题作为题单名，其余正文由页面渲染 */
function splitListTitle(markdown, fallback) {
  const lines = markdown.split(/\r?\n/);
  const index = lines.findIndex((line) => /^#\s+\S/.test(line));
  if (index < 0) return { title: fallback, content: markdown.trim() };
  const title = lines[index].replace(/^#\s+/, '').trim();
  lines.splice(index, 1);
  return { title: title || fallback, content: lines.join('\n').trim() };
}

function git(args, cwd = CACHE) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function cloneWithRetry(url) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      git(['-c', 'http.version=HTTP/1.1', 'clone', '--quiet', url, CACHE], ROOT);
      return true;
    } catch (error) {
      lastError = error;
      fs.rmSync(CACHE, { recursive: true, force: true });
      console.warn(`[sync] 克隆失败（第 ${attempt} 次），重试中 ...`);
    }
  }
  console.warn(`[sync] 克隆失败：${lastError?.message ?? lastError}`);
  return false;
}

function ensureRepo() {
  if (!fs.existsSync(path.join(CACHE, '.git'))) {
    fs.rmSync(CACHE, { recursive: true, force: true });
    console.log(`[sync] 克隆 ${REPO_URL} ...`);
    if (!cloneWithRetry(REPO_URL)) {
      throw new Error('无法访问数据源仓库，请检查网络后重试');
    }
  } else if (!OFFLINE) {
    console.log('[sync] 更新本地缓存 ...');
    try {
      git(['-c', 'http.version=HTTP/1.1', 'fetch', '--quiet', 'origin', REPO_BRANCH]);
      git(['reset', '--hard', '--quiet', `origin/${REPO_BRANCH}`]);
      git(['clean', '-fdq']);
    } catch (error) {
      console.warn(`[sync] 更新失败，沿用缓存：${error?.message ?? error}`);
    }
  } else {
    console.log('[sync] --offline：跳过远程更新，直接使用缓存');
  }
  // 中文路径不做转义，便于和相对路径直接比较
  git(['config', 'core.quotepath', 'false']);
}

/** 递归列出仓库内文件（POSIX 相对路径），跳过 .git */
function walk(dir, base = '') {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git') continue;
    const rel = base ? `${base}/${entry.name}` : entry.name;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, rel));
    else out.push(rel);
  }
  return out;
}

function readText(rel) {
  return fs.readFileSync(path.join(CACHE, rel), 'utf8');
}

function sanitizeId(value) {
  return value
    .replace(/[^\w\u4e00-\u9fa5-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

function containsToken(text, token) {
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^A-Za-z0-9])${escaped}([^A-Za-z0-9]|$)`, 'i').test(text);
}

/** 严格校验 YYYY-MM-DD：不存在的日期（如 2026-02-30）返回 false */
function isValidDateKey(key) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/**
 * 校验生成的站内数据：任何一项不合法都直接抛错，
 * 工作流因此失败且不会提交，避免坏数据把线上页面弄空白。
 */
function validateGenerated(records, lists) {
  const problems = [];
  const recordIds = new Set();
  for (const record of records) {
    if (!record.id) problems.push('存在缺少 id 的记录');
    else if (recordIds.has(record.id)) problems.push(`记录 id 重复：${record.id}`);
    recordIds.add(record.id);
    if (!isValidDateKey(record.date)) problems.push(`日期非法：${record.id} → ${record.date}`);
    if (!record.title?.trim()) problems.push(`缺少题名：${record.id}`);
    if (!record.source?.trim()) problems.push(`缺少来源：${record.id}`);
    if (!CATEGORIES.has(record.category)) problems.push(`分类非法：${record.id} → ${record.category}`);
    if (!Array.isArray(record.tags)) problems.push(`标签格式非法：${record.id}`);
    if (record.url && !/^https?:\/\/\S+$/.test(record.url)) {
      problems.push(`原题链接非法：${record.id} → ${record.url}`);
    }
  }
  const listIds = new Set();
  for (const list of lists) {
    if (!list.id) problems.push('存在缺少 id 的题单');
    else if (listIds.has(list.id)) problems.push(`题单 id 重复：${list.id}`);
    listIds.add(list.id);
    if (!list.title?.trim()) problems.push(`题单缺少标题：${list.id}`);
    if (!list.content?.trim()) problems.push(`题单正文为空：${list.id}`);
  }
  if (problems.length > 0) {
    console.error(`[sync] 数据校验失败，共 ${problems.length} 处：`);
    for (const problem of problems) console.error(`  - ${problem}`);
    throw new Error('生成数据校验未通过，已终止（不会提交坏数据）');
  }
  console.log('[sync] 数据校验通过');
}

function main() {
  ensureRepo();

  const allFiles = walk(CACHE).filter((f) => !f.startsWith('.'));
  const sizes = new Map(allFiles.map((f) => [f, fs.statSync(path.join(CACHE, f)).size]));

  // 题解笔记索引：优先与 .cpp 同名；无同名文件时，从 YYYYMMDD_Solution.md 按题目标题分段匹配
  const noteByBase = new Map();
  const dailyNoteByDir = new Map();
  const cppBasesByDir = new Map();
  for (const rel of allFiles) {
    if (!/^Daily_Problems\/\d{4}\/\d{2}\/\d{8}\//.test(rel)) continue;
    const dir = path.posix.dirname(rel);
    const file = path.posix.basename(rel);
    if (file.endsWith('.cpp')) {
      const base = path.posix.basename(file, '.cpp');
      cppBasesByDir.set(dir, [...(cppBasesByDir.get(dir) ?? []), base]);
    } else if (file.endsWith('.md')) {
      const base = path.posix.basename(file, '.md');
      noteByBase.set(`${dir}/${base}`, rel);
      if (/^(?:\d{8}_)?solution$/i.test(base)) dailyNoteByDir.set(dir, rel);
    }
  }

  // 同一天的合并题解按一级标题分段，标题中出现题号（如 # Codeforce/2285A/...）即归属该题
  const dailySectionByDirBase = new Map();
  for (const [dir, rel] of dailyNoteByDir) {
    const bases = cppBasesByDir.get(dir) ?? [];
    if (!bases.length) continue;
    for (const section of readText(rel).split(/\n(?=#\s+)/)) {
      const heading = section.split('\n', 1)[0];
      const base = bases.find((b) => containsToken(heading, b));
      if (base) dailySectionByDirBase.set(`${dir}/${base}`.toLowerCase(), section.trim());
    }
  }

  const records = [];
  // 题解按月份拆分：YYYY-MM → { recordId: note }
  const notesByMonth = new Map();
  const usedIds = new Map();
  const stats = { atcoder: 0, codeforces: 0, luogu: 0, other: 0 };
  let skippedEmpty = 0;
  let skippedStructure = 0;
  let noUrl = 0;
  let noNote = 0;

  for (const rel of allFiles) {
    if (!rel.startsWith('Daily_Problems/') || !rel.endsWith('.cpp')) continue;
    // 只接收 Daily_Problems/<年>/<月>/<YYYYMMDD>/.../*.cpp
    const matched = rel.match(/^Daily_Problems\/(\d{4})\/(\d{2})\/(\d{8})\/(.+\.cpp)$/);
    if (!matched) {
      skippedStructure += 1;
      continue;
    }
    if (sizes.get(rel) === 0) {
      skippedEmpty += 1;
      continue;
    }
    const [, , , dateKey] = matched;
    const date = `${dateKey.slice(0, 4)}-${dateKey.slice(4, 6)}-${dateKey.slice(6, 8)}`;
    const base = path.posix.basename(matched[4], '.cpp');

    // 按文件名识别来源并拼原题链接
    let source = '其他';
    let url;
    let statsKey = 'other';
    const at = base.match(/^AT_abc(\d+)_([a-z])$/i) ?? base.match(/^abc(\d+)([a-z])$/i);
    const cf = base.match(/^(\d{3,5})([A-Z]\d?)$/);
    if (/^[PB]\d+/i.test(base)) {
      source = '洛谷';
      statsKey = 'luogu';
      url = `https://www.luogu.com.cn/problem/${base}`;
    } else if (at) {
      source = 'AtCoder';
      statsKey = 'atcoder';
      url = `https://atcoder.jp/contests/abc${at[1]}/tasks/abc${at[1]}_${at[2].toLowerCase()}`;
    } else if (cf) {
      source = 'Codeforces';
      statsKey = 'codeforces';
      url = `https://codeforces.com/problemset/problem/${cf[1]}/${cf[2]}`;
    }

    const rawId = `daily-${dateKey}-${base}`;
    const idBase = sanitizeId(rawId);
    const n = usedIds.get(idBase) ?? 0;
    usedIds.set(idBase, n + 1);
    const id = n === 0 ? idBase : `${idBase}-${n + 1}`;

    const dir = path.posix.dirname(rel);
    const ownNoteRel = noteByBase.get(`${dir}/${base}`);
    const daySection = dailySectionByDirBase.get(`${dir}/${base}`.toLowerCase());
    const onlyNoteRel = cppBasesByDir.get(dir)?.length === 1 ? dailyNoteByDir.get(dir) : undefined;
    let parsed;
    if (ownNoteRel) {
      parsed = parseSolution(readText(ownNoteRel));
    } else if (daySection) {
      parsed = parseSolution(daySection);
    } else if (onlyNoteRel) {
      parsed = parseSolution(readText(onlyNoteRel));
    } else {
      parsed = { note: '', difficulty: undefined, difficultyLabel: undefined, tags: [], category: '' };
    }
    const { difficulty, difficultyLabel, tags } = parsed;
    const title = parsed.note ? extractProblemName(parsed.note, base) : base;
    const note = parsed.note ? stripLeadingHeading(parsed.note) : '';

    if (parsed.category && !CATEGORIES.has(parsed.category)) {
      console.warn(`[sync] ${base} 的 category 非法：${parsed.category}`);
    }
    const category = CATEGORIES.has(parsed.category) ? parsed.category : 'other';

    const month = date.slice(0, 7);
    if (note) {
      const monthNotes = notesByMonth.get(month) ?? new Map();
      monthNotes.set(id, note);
      notesByMonth.set(month, monthNotes);
    }

    if (!url) noUrl += 1;
    if (!note) noNote += 1;

    records.push({
      id,
      title,
      source,
      url,
      category,
      tags,
      date,
      hasNote: Boolean(note),
      difficulty,
      difficultyLabel,
    });
    stats[statsKey] += 1;
  }

  records.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  // 题单：数据源仓库 题单/<专题>/<专题>.md，按专题文件夹聚合
  const lists = [];
  const usedListIds = new Set();
  for (const rel of allFiles) {
    if (!rel.startsWith('题单/') || !rel.endsWith('.md')) continue;
    const parts = rel.split('/');
    const folder = parts.length >= 3 ? parts[1] : path.posix.basename(rel, '.md');
    const { title, content } = splitListTitle(readText(rel), folder);
    const baseId = sanitizeId(folder) || `list-${lists.length + 1}`;
    let id = baseId;
    let suffix = 1;
    while (usedListIds.has(id)) {
      suffix += 1;
      id = `${baseId}-${suffix}`;
    }
    usedListIds.add(id);
    lists.push({ id, title, content });
  }
  lists.sort((a, b) => a.title.localeCompare(b.title, 'zh-CN'));

  // 先整体校验，再落盘：校验失败时一个文件都不会写
  validateGenerated(records, lists);

  fs.mkdirSync(path.dirname(OUT_DATA), { recursive: true });
  const source = `// 本文件由 scripts/sync-daily.mjs 自动生成，请勿手动修改。\n// 数据来源：${REPO_URL}（${REPO_BRANCH} 分支）Daily_Problems\nimport type { SolveRecord } from '../types';\n\nexport const DAILY_RECORDS: SolveRecord[] = ${JSON.stringify(records, null, 2)};\n`;
  fs.writeFileSync(OUT_DATA, source, 'utf8');

  // 题解分片：清掉旧月份后按月输出，前端打开题解时再按需加载
  fs.rmSync(NOTES_DIR, { recursive: true, force: true });
  fs.mkdirSync(NOTES_DIR, { recursive: true });
  let noteCount = 0;
  for (const [month, monthNotes] of [...notesByMonth.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const content = `// 本文件由 scripts/sync-daily.mjs 自动生成，请勿手动修改。\n// ${month} 题解，打开该月任意题解时按需加载\nexport const NOTES: Record<string, string> = ${JSON.stringify(Object.fromEntries(monthNotes), null, 2)};\n`;
    fs.writeFileSync(path.join(NOTES_DIR, `${month}.ts`), content, 'utf8');
    noteCount += monthNotes.size;
  }

  fs.mkdirSync(path.dirname(OUT_LISTS), { recursive: true });
  fs.writeFileSync(
    OUT_LISTS,
    `// 本文件由 scripts/sync-daily.mjs 自动生成，请勿手动修改。\n// 数据来源：${REPO_URL}（${REPO_BRANCH} 分支）题单\nimport type { ProblemList } from '../types';\n\nexport const PROBLEM_LISTS: ProblemList[] = ${JSON.stringify(lists, null, 2)};\n`,
    'utf8',
  );

  console.log('[sync] 完成');
  console.log(`[sync] AtCoder ${stats.atcoder}，Codeforces ${stats.codeforces}，洛谷 ${stats.luogu}，其他 ${stats.other}`);
  console.log(`[sync] 共 ${records.length} 条，其中 ${noteCount} 篇题解，无题解 ${noNote} 条，无原题链接 ${noUrl} 条，跳过空文件 ${skippedEmpty}，不符合目录结构 ${skippedStructure}`);
  console.log(`[sync] 输出 ${path.relative(ROOT, OUT_DATA)} 与 ${path.relative(ROOT, NOTES_DIR)}/`);
  console.log(`[sync] 题单 ${lists.length} 个 → ${path.relative(ROOT, OUT_LISTS)}`);
}

main();
