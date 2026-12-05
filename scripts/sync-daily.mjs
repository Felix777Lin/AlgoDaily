#!/usr/bin/env node
/**
 * 从 GitHub 仓库（默认 Felix777Lin/Aigorithm-Contest）同步 Daily_Problems：
 *   1. 克隆/更新到 .contest-cache（已 gitignore，不提交）
 *   2. 按目录结构解析 Daily_Problems/<年>/<月>/<YYYYMMDD>/*.cpp，
 *      并依据文件名识别 AtCoder / Codeforces / 洛谷
 *   3. 读取同名 .md 题解作为记录笔记（同目录仅一题时兼容 YYYYMMDD_Solution.md）
 *   4. 生成 src/data/generated/daily-records.ts（记录元数据 + 题解笔记）
 *
 * 日期直接取日期文件夹名（如 20261204 → 2026-12-04），不再依赖提交时间。
 * 未推送时可用 --local 直接读取本机比赛仓库工作区。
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
const META_FILE = path.join(ROOT, 'scripts', 'daily-meta.json');
// 网络不可用时可用 --offline 直接读取已有缓存
const OFFLINE = process.argv.includes('--offline') || process.env.CONTEST_OFFLINE === '1';
// 未推送到 GitHub 时可用 --local 直接读取本机仓库工作区
const LOCAL = process.argv.includes('--local');
const LOCAL_REPO = path.resolve(process.env.CONTEST_LOCAL ?? 'D:\\Aigorithm-Contest');
const SOURCE = LOCAL ? LOCAL_REPO : CACHE;

const CATEGORIES = new Set(['sorting', 'searching', 'dp', 'graph', 'tree', 'other']);

/** 读取人工维护的分类映射（键为不含 .cpp 的文件名）；缺失或非法时用默认值 */
function loadMeta() {
  if (!fs.existsSync(META_FILE)) return {};
  try {
    const raw = JSON.parse(fs.readFileSync(META_FILE, 'utf8'));
    return raw && typeof raw === 'object' ? raw : {};
  } catch (error) {
    console.warn(`[sync] daily-meta.json 解析失败，忽略映射：${error.message}`);
    return {};
  }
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
  if (LOCAL) {
    if (!fs.existsSync(LOCAL_REPO)) throw new Error(`本地仓库不存在：${LOCAL_REPO}`);
    console.log(`[sync] --local：直接读取本地仓库 ${LOCAL_REPO}`);
    return;
  }
  if (!fs.existsSync(path.join(CACHE, '.git'))) {
    fs.rmSync(CACHE, { recursive: true, force: true });
    console.log(`[sync] 克隆 ${REPO_URL} ...`);
    if (!cloneWithRetry(REPO_URL)) {
      // 网络不可用时回退到本机同名仓库（仍是同一个 git 仓库与提交历史）
      const local = process.env.CONTEST_LOCAL ?? 'D:\\Aigorithm-Contest';
      if (!fs.existsSync(path.join(local, '.git'))) throw new Error('无法访问远程仓库，且没有可用的本地仓库副本');
      console.warn(`[sync] 使用本地仓库副本：${local}`);
      git(['clone', '--quiet', local, CACHE], ROOT);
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
  return fs.readFileSync(path.join(SOURCE, rel), 'utf8');
}

function sanitizeId(value) {
  return value
    .replace(/[^\w\u4e00-\u9fa5-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

function main() {
  ensureRepo();

  const allFiles = walk(SOURCE).filter((f) => !f.startsWith('.'));
  const sizes = new Map(allFiles.map((f) => [f, fs.statSync(path.join(SOURCE, f)).size]));

  // 题解笔记索引：优先与 .cpp 同名；同目录只有一题时兼容 YYYYMMDD_Solution.md / Solution.md
  const noteByBase = new Map();
  const dailyNoteByDir = new Map();
  const cppCountByDir = new Map();
  for (const rel of allFiles) {
    if (!/^Daily_Problems\/\d{4}\/\d{2}\/\d{8}\//.test(rel)) continue;
    const dir = path.posix.dirname(rel);
    const file = path.posix.basename(rel);
    if (file.endsWith('.cpp')) {
      cppCountByDir.set(dir, (cppCountByDir.get(dir) ?? 0) + 1);
    } else if (file.endsWith('.md')) {
      const base = path.posix.basename(file, '.md');
      noteByBase.set(`${dir}/${base}`, rel);
      if (/^(?:\d{8}_)?solution$/i.test(base)) dailyNoteByDir.set(dir, rel);
    }
  }

  const meta = loadMeta();
  const records = [];
  const usedIds = new Map();
  const stats = { atcoder: 0, codeforces: 0, luogu: 0, other: 0 };
  let skippedEmpty = 0;
  let skippedStructure = 0;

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
    const noteRel =
      noteByBase.get(`${dir}/${base}`) ??
      (cppCountByDir.get(dir) === 1 ? dailyNoteByDir.get(dir) : undefined);
    const note = noteRel ? readText(noteRel).trim() : '';

    const override = meta[base] ?? {};
    if (override.category && !CATEGORIES.has(override.category)) {
      console.warn(`[sync] daily-meta.json 中 ${base} 的 category 非法：${override.category}`);
    }
    const category = CATEGORIES.has(override.category) ? override.category : 'other';

    records.push({
      id,
      title: base,
      source,
      url,
      category,
      tags: [],
      date,
      note,
    });
    stats[statsKey] += 1;
  }

  records.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  fs.mkdirSync(path.dirname(OUT_DATA), { recursive: true });
  const source = `// 本文件由 scripts/sync-daily.mjs 自动生成，请勿手动修改。\n// 数据来源：${REPO_URL}（${REPO_BRANCH} 分支）Daily_Problems\nimport type { SolveRecord } from '../types';\n\nexport const DAILY_RECORDS: SolveRecord[] = ${JSON.stringify(records, null, 2)};\n`;
  fs.writeFileSync(OUT_DATA, source, 'utf8');

  console.log('[sync] 完成');
  console.log(`[sync] AtCoder ${stats.atcoder}，Codeforces ${stats.codeforces}，洛谷 ${stats.luogu}，其他 ${stats.other}`);
  console.log(`[sync] 共 ${records.length} 条，跳过空文件 ${skippedEmpty}，不符合目录结构 ${skippedStructure}`);
  console.log(`[sync] 输出 ${path.relative(ROOT, OUT_DATA)}`);
}

main();
