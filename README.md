# AlgoDaily

个人算法题解归档站点：在比赛仓库提交题解，同步后按日期归档，并把专题题单渲染成「题单」页。纯静态（无后端、无数据库），数据随构建打包，部署在 Cloudflare Pages。

> 站点只读，所有内容变更都通过提交数据源仓库完成。

## 技术栈

React 19 · React Router 7 · antd 5 · Vite 6 · TypeScript · pnpm；Markdown 渲染使用 react-markdown + KaTeX + highlight.js。

## 目录

```text
src/
├── data/          generated/ 生成数据（勿手改）、notes.ts 按需加载、records.ts 数据入口
├── pages/         首页 / 归档 / 题单 / 统计 / 题目详情
├── components/    记录卡片、Markdown、热力图等
├── config/        导航与路由
└── utils/         日期与热力图工具
scripts/sync-daily.mjs         数据同步脚本
.github/workflows/             每日数据同步
public/_redirects              SPA 回退规则
```

## 本地开发

```bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # 类型检查 + 打包到 dist/
pnpm preview    # 预览构建产物
```

## 数据同步

数据来自公开仓库 `Felix777Lin/Aigorithm-Contest`，同步脚本会拉取两类内容：

```text
Daily_Problems/<年>/<月>/<YYYYMMDD>/   # 每日代码与同名 .md 题解
题单/<专题>/<专题>.md                  # 专题题单
```

```bash
pnpm sync:daily
```

生成 `src/data/generated/` 下的 `daily-records.ts`（记录）、`notes/YYYY-MM.ts`（按月题解）、`problem-lists.ts`（题单）；题解在打开时才加载。同步只读 GitHub 远程仓库，缓存目录 `.contest-cache/` 已 gitignore。

按文件名识别题目来源：`Pxxxx` / `Bxxxx` → 洛谷，`abcNNNa` → AtCoder，`1030A` → Codeforces，其余为「其他」。

### 题解格式

在日期目录下放与 `.cpp` 同名的 `.md`（如 `2276A.cpp` + `2276A.md`）；也可以把当天多题合并写成 `YYYYMMDD_Solution.md`，按每题的 `# 标题` 分段自动匹配，标题需包含题号（如 `# Codeforce/2285A/Composite Permutation`）；只有一题时整篇归该题。难度、标签、分类写在题解开头的 `meta` 块中（会从正文移除）：

````markdown
# Codeforces/2276A/Perfect Sandwiches

原题链接：[Problem - 2276A - Codeforces](https://codeforces.com/contest/2276/problem/A)

```meta
difficulty: 800
tags: 模拟, 贪心
category: dp
```

## 题意
...
````

| 字段 | 说明 |
| --- | --- |
| `difficulty` | `简单/中等/困难` 或 `easy/medium/hard`，也接受数值评分（如 `800`）；不写则不显示 |
| `tags` | 算法标签，如 `模拟, 贪心` |
| `category` | `sorting/searching/dp/graph/tree/other`，默认 `other` |

题目名称优先取题解首行标题（如 `# Codeforce/469A/I Wanna Be the Guy` → `I Wanna Be the Guy`），没有题解时使用文件名；首行会从正文移除。也兼容顶部 frontmatter，meta 块优先。

## 自动同步

`.github/workflows/sync-daily.yml` 每天 12:00（北京时间）运行 `pnpm sync:daily`，仅在生成内容变化时提交；也可在 Actions 页面手动触发。生成数据更新后 Cloudflare Pages 会自动构建发布。

## 部署

线上地址：**https://acmloj.dpdns.org**（Cloudflare Pages 项目 `algodaily`）

Cloudflare Pages：Connect to Git → 选择本仓库；Framework preset 选 Vite，构建命令 `pnpm build`，输出目录 `dist`，环境变量 `NODE_VERSION=22`。`public/_redirects` 已配置 SPA 回退，直接访问 `/archive`、`/lists`、`/stats`、`/problem/:id` 不会 404。推送后自动构建发布。

## 页面

- `/`：概览、最近 7 天、标签速览、按天分组的无限滚动
- `/archive`：按月归档表格，分类 / 关键词 / 标签筛选（条件写入 URL）
- `/lists`：专题题单
- `/stats`：年度热力图与刷题趋势
- `/problem/:id`：题解详情、原题入口、前后题导航
