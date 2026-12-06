# AlgoDaily

个人算法题解归档静态站点。每天在比赛仓库的日期目录中提交题解代码，同步后按日期归档，同时把仓库里的专题题单渲染成「题单」页，支持分类、标签筛选与统计。

**纯静态站点**：没有后端、没有数据库。刷题记录由同步脚本从比赛仓库生成，构建时被打包进前端，推送到远程仓库后由 Cloudflare Pages 自动构建发布。

## 技术栈

| 层 | 选型 |
| --- | --- |
| 前端 | React 19、React Router 7、antd 5（`@ant-design/v5-patch-for-react-19`）、Vite 6 |
| 内容渲染 | react-markdown + remark-math + rehype-katex + rehype-highlight（Markdown / LaTeX / 代码高亮） |
| 数据 | 数据源仓库同步的记录元数据（构建期打包）+ 按月拆分的题解（打开时按需加载） |
| 部署 | Cloudflare Pages（免费额度） |
| 包管理 | pnpm |

## 目录结构

```text
.
├── src/
│   ├── data/
│   │   ├── generated/          sync-daily 生成的元数据、按月题解与题单（勿手改）
│   │   ├── notes.ts            按月份按需加载题解
│   │   ├── records.ts          记录合并、按日期排序
│   │   └── types.ts            SolveRecord 等类型与中文标签
│   ├── components/             热力图、记录卡片、Markdown 渲染等通用组件
│   ├── config/navigation.tsx   导航 / 路由元数据
│   ├── pages/                  首页 / 归档 / 题单 / 统计 / 题目详情
│   └── utils/                  日期键、热力图
├── public/_redirects           Cloudflare Pages 的 SPA 回退规则
├── scripts/sync-daily.mjs      从 GitHub 数据源仓库同步题目、题解与题单
├── vite.config.ts              构建分包配置
└── package.json
```

## 快速开始

```bash
pnpm install
pnpm dev        # http://localhost:5173
```

其他脚本：`pnpm build`（`tsc --noEmit && vite build`，产物在 `dist/`）、`pnpm preview`（本地预览构建产物）。

## 同步日常刷题仓库

`scripts/sync-daily.mjs` 从公开的 GitHub 仓库 `Felix777Lin/Aigorithm-Contest` 同步两类内容：`Daily_Problems/`（每日刷题代码与题解）和 `题单/`（专题题单）。日常记录目录按「年 / 月 / 日期」组织：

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
# 从 GitHub 拉取最新数据并生成前端数据文件
pnpm sync:daily
```

生成 `src/data/generated/daily-records.ts`（记录元数据）、`src/data/generated/notes/YYYY-MM.ts`（按月拆分的题解，打开题解时才加载）与 `src/data/generated/problem-lists.ts`（`题单/` 目录下的专题题单）。

题解写在日期目录下与 `.cpp` **同名**的 `.md`（如 `2276A.cpp` + `2276A.md`），同步后会作为该题的「题解」；如果当天只有一道题，也兼容 `YYYYMMDD_Solution.md` 或 `Solution.md`。题解正文会写进对应月份的 `notes/YYYY-MM.ts`，多个题同一天时请使用同名 `.md` 区分。代码直接写在题解的 Markdown 代码块中，站点不再单独维护代码文件。

专题题单写在仓库根目录的 `题单/<专题>/<专题>.md`：文件首个一级标题作为题单名，其余正文渲染到站点的「题单」页（`/lists`）。

难度和算法标签写在题解**开头**的 `meta` 代码块中（原题链接之后、正文之前），同步时会被解析成难度标签与标签，并从题解正文中移除：

````markdown
# Codeforces/2276A/Perfect Sandwiches

原题链接：[Problem - 2276A - Codeforces](https://codeforces.com/contest/2276/problem/A)

```meta
difficulty: 800
tags: 模拟, 贪心
```

## 题意
...
````

> 同步脚本也能识别写在其他位置的 `meta` 块，但建议统一放在开头。

字段说明：

| 字段 | 说明 |
| --- | --- |
| `difficulty` | `简单` / `中等` / `困难`（或 `easy` / `medium` / `hard`），也接受数值评分（如 Codeforces `800`，按 `<1200` / `≤1800` / 更高分档着色并原样显示）；中文键名 `难度` 也可以；未写不显示难度标签 |
| `tags` | 算法标签，支持 `[模拟, 贪心]` 或 `模拟, 贪心`，中英文逗号与顿号均可；也接受中文键名 `标签` / `算法` |

也兼容写在题解顶部 frontmatter 中（`---` 包裹），meta 块优先。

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
- 扫描 `Daily_Problems/<年>/<月>/<YYYYMMDD>/` 下的 `.cpp`，并读取同名 `.md` 作为题解；其他位置的文件会被跳过
- 分类默认 `other`，可在 `scripts/daily-meta.json` 按文件名覆盖；仓库里没有「是否独立解出」，因此不显示该标签
- 难度与算法标签来自题解开头的 meta 块（其他位置也能识别），未写时记录没有难度标签、标签为空
- 标题优先从题解首行提取（如 `# Codeforce/469A/I Wanna Be the Guy` → `I Wanna Be the Guy`），没有题解时使用文件名；首行标题会从正文中移除，避免重复
- 题解优先读取同名 `.md`；同目录多道题时不会复用 `Solution.md`，避免笔记串题
- 空文件会被跳过
- 缓存目录 `.contest-cache/` 已 gitignore；同步始终从 GitHub 远程仓库拉取最新数据
- 仓库更新后重新执行 `pnpm sync:daily` 并提交生成结果；`pnpm dev` / `pnpm build` 不会自动联网同步

## 自动同步（GitHub Actions）

仓库内置 `.github/workflows/sync-daily.yml`：

- 每天 12:00（Asia/Shanghai）和手动触发时执行 `pnpm sync:daily`
- 只有 `src/data/generated` 有变化时才提交并 push，Cloudflare Pages 随后自动构建
- 数据源仓库为公开仓库，工作流可直接克隆；若改为私有仓库，需要自行配置访问 token 或修改工作流
- 工作流需要 `contents: write` 权限；仓库开启分支保护时，需要允许 GitHub Actions 推送

## 部署到 Cloudflare Pages

1. 把仓库推送到 GitHub（可为私有仓库）。
2. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git，选择该仓库。
3. 构建配置：
   - Framework preset：Vite
   - Build command：`pnpm build`
   - Build output directory：`dist`
4. 保存并部署。`public/_redirects` 已包含 `/* /index.html 200`，直接访问 `/archive`、`/lists`、`/stats`、`/problem/:id` 不会 404。

## 功能模块

- **首页 `/`**：展示数据概览、最近 7 天速览、算法标签速览，以及按自然日分组、支持无限滚动的刷题记录；没有记录的日子会显示「啊哦，今天偷懒了！！！」提示。题解直接平铺展示，题名进入详情页，Markdown 渲染器按需加载。
- **归档 `/archive`**：按月份分组的表格式归档，日期与题目分列展示；题名进入详情页，日期与行尾箭头保留右侧抽屉快速预览。支持分类多选、关键词、标签筛选，筛选条件写回 URL。题解内容按需加载，因此不参与关键词搜索。
- **题单 `/lists`**：渲染数据源仓库 `题单/` 目录下的专题题单，每个题单以「标题 + 完整 Markdown 正文」展示，包含该类别的题目链接与参考代码。
- **题目详情 `/problem/:id`**：每道题都有可分享的固定链接，包含完整题解、原题入口、较新/较旧题目导航和共同标签的相关题目；直接刷新或打开深链均可用。
- **统计 `/stats`**：按年份切换热力图与年度/月度刷题趋势，并统计刷题总数、独立解出、题目来源、涉及分类及分类分布。

## 已知限制

- **页面内不能新增/编辑记录**：所有数据变更都走 git；网页只读。
- **同步记录的信息有限**：日常刷题记录的标题优先从题解首行提取，没有题解时使用题号；未配置 `daily-meta.json` 时分类为 `other`，日期取自日期文件夹名。
- **每次更新需要重新构建**：记录随构建打包，改完 Markdown 要提交推送才会生效。
- **包体**：题解已按月拆分并按需加载，Markdown / KaTeX / 高亮也在展开题解时才加载；记录元数据仍随构建打包，日常使用量级下无需额外处理。
- **没有测试**：仓库没有 `*.test.*` / `*.spec.*` 文件，`pnpm build` 只做类型检查加打包。
- **单用户、无鉴权**：站点内容公开，发布后的页面对所有人可见。
