# AlgoDaily

个人算法题解归档站点。每天按日期从内置题库中确定性抽一道题作为练习入口，做过的题目按日期归档，支持分类、标签筛选与统计。

**纯静态站点**：没有后端、没有数据库。刷题记录就是仓库里的 Markdown 文件，构建时被打包进前端，推送到远程仓库后由 Cloudflare Pages 自动构建发布。

## 技术栈

| 层 | 选型 |
| --- | --- |
| 前端 | React 19、React Router 7、antd 5（`@ant-design/v5-patch-for-react-19`）、Vite 6 |
| 内容渲染 | react-markdown + remark-math + rehype-katex + rehype-highlight（Markdown / LaTeX / 代码高亮） |
| 数据 | 仓库内 Markdown 文件（构建期打包）+ 日常刷题仓库同步的元数据（代码按需加载） |
| 部署 | Cloudflare Pages（私有仓库，免费额度） |
| 包管理 | pnpm |

## 目录结构

```text
.
├── src/
│   ├── data/
│   │   ├── problems/*.md       题库（构建期打包进前端）
│   │   ├── problems.ts         题库加载、frontmatter 解析、每日确定性选题
│   │   ├── records/*.md        手写刷题记录与题解
│   │   ├── generated/          sync-daily 自动生成的日常刷题元数据（勿手改）
│   │   ├── records.ts          记录合并、按日期排序
│   │   └── types.ts            SolveRecord 等类型与中文标签
│   ├── components/             热力图、记录卡片、Markdown 渲染等通用组件
│   ├── config/navigation.tsx   导航 / 路由元数据
│   ├── hooks/                  useRecords（只读）
│   ├── pages/                  首页 / 归档 / 统计 / 题面详情
│   └── utils/                  日期键、热力图
├── public/_redirects           Cloudflare Pages 的 SPA 回退规则
├── public/daily/code/          日常刷题代码（sync-daily 生成，按需加载）
├── scripts/sync-daily.mjs      从 GitHub 仓库 Daily_Problems 同步代码
├── vite.config.ts              构建分包配置
└── package.json
```

## 快速开始

```bash
pnpm install
pnpm dev        # http://localhost:5173
```

其他脚本：`pnpm build`（`tsc --noEmit && vite build`，产物在 `dist/`）、`pnpm preview`（本地预览构建产物）。

## 新增一条刷题记录

在 `src/data/records/` 下新建一个 Markdown 文件，例如 `2026-12-04-two-sum.md`：

````markdown
---
date: 2026-12-04
title: 两数之和
source: LeetCode
url: https://leetcode.cn/problems/two-sum/
category: searching
tags: [哈希表, 数组]
solved: true
---

## 思路

用哈希表记录已经遍历过的元素，边遍历边查补数。

```cpp
class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        // ...
    }
};
```
````

字段说明：

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `date` | 是 | 完成日期 `YYYY-MM-DD`，同时决定归档月份 |
| `title` | 是 | 题目名称 |
| `source` | 是 | 来源（LeetCode / 洛谷 / Codeforces 等，自由填写） |
| `category` | 是 | `sorting` / `searching` / `dp` / `graph` / `tree` / `other`，非法值按 `other` 处理 |
| `tags` | 否 | `[a, b]` 或 `a, b`，中英文逗号均可 |
| `solved` | 否 | `true` 独立解出（默认）；`false` 表示看了题解 |
| `url` | 否 | 原题链接 |
| `id` | 否 | 缺省使用文件名（不含 `.md`） |

frontmatter 之后的正文就是「我的笔记」，支持 Markdown、LaTeX 公式和代码块高亮（代码块标注语言即可，例如 ` ```cpp `）。

提交并推送后，Cloudflare Pages 重新构建，线上自动出现这条记录。

## 同步日常刷题仓库

`scripts/sync-daily.mjs` 从 GitHub 仓库 `Felix777Lin/Aigorithm-Contest` 的 `Daily_Problems/` 目录同步每日刷题代码，目录按「年 / 月 / 日期」组织：

```text
Daily_Problems/
└── 2026/
    └── 12/
        └── 20261204/
            ├── 1030A.cpp
            └── P1090.cpp
```

同步时按文件名识别来源并拼接原题链接：

- `Pxxxx` / `Bxxxx` → 洛谷
- `abcNNNa` / `AT_abcNNN_x` → AtCoder
- `数字+字母`（如 `1030A`）→ Codeforces
- 其他文件名 → 来源「其他」

```bash
pnpm sync:daily
```

生成两类文件（都需要提交）：

- `src/data/generated/daily-records.ts`：记录元数据
- `public/daily/code/<id>.txt`：代码，展开「解题代码」时才加载

可选：补充分类。在 `scripts/daily-meta.json` 中按文件名（不含 `.cpp`）配置，未配置的保持 `other`：

```json
{
  "1030A": { "category": "other" },
  "P1090": { "category": "sorting" }
}
```

`category` 可选 `sorting` / `searching` / `dp` / `graph` / `tree` / `other`。

规则与限制：

- 日期直接取日期文件夹名（`20261204` → `2026-12-04`）
- 只同步 `Daily_Problems/<年>/<月>/<YYYYMMDD>/` 下的 `.cpp`，其他位置的文件会被跳过
- 分类默认 `other`，可在 `scripts/daily-meta.json` 按文件名覆盖；仓库里没有「是否独立解出」，因此不显示该标签
- 标题使用文件名（如 `1030A`、`P1090`），不在本地维护题目标题
- 空文件会被跳过
- 缓存目录 `.contest-cache/` 已 gitignore；网络不通时可用 `CONTEST_LOCAL` 指定本地仓库路径
- 仓库更新后重新执行 `pnpm sync:daily` 并提交生成结果；`pnpm dev` / `pnpm build` 不会自动联网同步

## 部署到 Cloudflare Pages

1. 把仓库推送到 GitHub（可为私有仓库）。
2. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git，选择该仓库。
3. 构建配置：
   - Framework preset：Vite
   - Build command：`pnpm build`
   - Build output directory：`dist`
4. 保存并部署。`public/_redirects` 已包含 `/* /index.html 200`，直接访问 `/archive`、`/stats`、`/problems/xxx` 不会 404。

## 功能模块

- **首页 `/`**：展示今天的日期、年度热力图，以及按日期分组、支持无限滚动的刷题记录。
- **题面详情 `/problems/:problemId`**：渲染题面 Markdown，支持 KaTeX 公式与代码高亮，展示来源、难度、时间/内存限制等元信息；正文缺失时给出「题面待收录」提示与原题链接。
- **归档 `/archive`**：按月份分组、按日期排列的紧凑时间线，代码/笔记在右侧抽屉查看；支持分类多选、关键词、标签筛选，筛选条件写回 URL。
- **统计 `/stats`**：按年份切换热力图，并统计刷题总数、独立解出、题目来源、涉及分类，以及分类分布。

## 已知限制

- **题库正文大量缺失**：`src/data/problems/` 共 54 篇 Markdown，其中 52 篇只有 frontmatter、正文为空（实测统计）。首页选题只会从正文非空的题目中抽取；若全部为空则退回全量，此时详情页给出「题面待收录」提示与原题链接。
- **页面内不能新增/编辑记录**：所有数据变更都走 git；网页只读。
- **同步记录的信息有限**：日常刷题记录的标题使用文件名（题号），未配置 `daily-meta.json` 时分类为 `other`，日期取自日期文件夹名。
- **每次更新需要重新构建**：记录随构建打包，改完 Markdown 要提交推送才会生效。
- **包体随记录增长**：记录全部打进前端包，上千条后建议改为运行时按年加载 JSON。
- **没有测试**：仓库没有 `*.test.*` / `*.spec.*` 文件，`pnpm build` 只做类型检查加打包。
- **单用户、无鉴权**：站点内容公开（Cloudflare Pages 可配合私有仓库，但发布后的页面仍是公开的）。
