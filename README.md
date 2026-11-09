# AlgoDaily

个人每日刷题打卡应用。每天按日期从内置题库中确定性抽一道题，配合打卡热力图、刷题记录归档与统计，把「每天写一道题」这件事变得可追踪。

前端是 React 单页应用，后端用 Hono 暴露 JSON 接口，数据持久化在 MySQL。

## 技术栈

| 层 | 选型 |
| --- | --- |
| 前端 | React 19、React Router 7、antd 5（`@ant-design/v5-patch-for-react-19`）、Vite 6 |
| 内容渲染 | react-markdown + remark-math + rehype-katex + rehype-highlight（Markdown / LaTeX / 代码高亮） |
| 后端 | Hono 4 + `@hono/node-server`，运行在 8787 端口 |
| 数据库 | MySQL + Drizzle ORM（`mysql2` 驱动，`dateStrings: true` 避免时区换算） |
| 建表 | `drizzle-kit push`（按 schema 直推，无迁移文件） |
| 包管理 | pnpm（workspace 含根目录与 `server`） |

## 目录结构

```text
.
├── src/                        前端源码
│   ├── api/client.ts           接口封装、localStorage 旧数据迁移
│   ├── components/             热力图、记录卡片、Markdown 渲染等通用组件
│   ├── config/navigation.tsx   导航 / 路由元数据（菜单、路由、标签页标题共用）
│   ├── data/
│   │   ├── problems.ts         题库加载、frontmatter 解析、每日确定性选题
│   │   ├── problems/*.md       题库（当前 54 篇，构建期打包进前端）
│   │   └── types.ts            SolveRecord 等类型与中文标签
│   ├── hooks/                  useRecords / useCheckins
│   ├── pages/                  今日挑战 / 归档 / 统计 / 题面详情
│   └── utils/                  日期键、热力图、打卡统计、错误文案
├── server/                     后端
│   ├── index.ts                Hono 路由与错误兜底
│   ├── db/{schema,config,client}.ts  表定义 / 连接配置 / 连接池
│   ├── drizzle.config.ts       drizzle-kit 配置（out: ./drizzle）
│   └── scripts/init.mts        首次初始化：建库、建专用账号、写入 .env
├── vite.config.ts              开发代理 /api → http://localhost:8787，构建分包
└── package.json
```

## 快速开始

前置条件：Node.js 与 pnpm（`pnpm-lock.yaml`、`pnpm-workspace.yaml` 已在仓库中），以及本机可用的 MySQL。
Node.js 版本未在 `package.json` 的 `engines` 中声明，**未验证**；MySQL 版本**未验证**（需支持 `utf8mb4`）。

### 第一步：数据库

在仓库根目录安装依赖（workspace 会一并安装 `server` 依赖）：

```bash
pnpm install
```

首次使用，进入 `server` 目录执行初始化脚本。该脚本是交互式的，会要求输入 MySQL root 密码与应用账号密码，然后创建 `AlgoDaily` 库（utf8mb4）、创建仅授权该库的 `algodaily` 账号，并把应用账号密码写入 `server/.env`（root 密码不落盘）：

```bash
cd server
npx tsx scripts/init.mts
```

账号准备就绪后，按 `server/db/schema.ts` 建表：

```bash
pnpm db:push          # = drizzle-kit push
```

若数据库与账号已存在，也可以手动复制 `server/.env.example` 为 `server/.env` 并填写连接信息，再执行 `pnpm db:push`。

### 第二步：后端

```bash
pnpm --dir server dev      # 等价于在 server 目录执行 pnpm dev（tsx watch index.ts）
```

监听端口取自 `server/.env` 的 `PORT`，缺省 8787。启动后可访问 `GET /api/health` 自检。

### 第三步：前端

另开一个终端：

```bash
pnpm dev:web               # vite，默认 http://localhost:5173
```

端口未在 `vite.config.ts` 中显式配置，采用 Vite 默认值（**未验证**具体端口是否被占用时会变化）。前端所有 `/api` 请求由代理转发到 `http://localhost:8787`。

也可以一条命令同时启动前后端（`concurrently`）：

```bash
pnpm dev
```

其他脚本：`pnpm build`（`tsc --noEmit && vite build`）、`pnpm preview`。本次仅编写文档，未执行构建，**构建结果未验证**。

## 功能模块

- **今日挑战 `/`**：展示今天的日期与「每日一题」（按日期键哈希确定性选取，同一天永远同一题）、打卡按钮、按日期分组并支持无限滚动的刷题记录、年度热力图；若浏览器里还留有旧版 localStorage 数据，会提示一键迁移到数据库。
- **题面详情 `/problems/:problemId`**：渲染题面 Markdown，支持 KaTeX 公式与代码高亮，展示来源、难度、时间/内存限制等元信息；正文缺失时给出「题面待收录」提示与原题链接。
- **归档 `/archive`**：按月份分组展示全部记录，支持分类多选、难度、关键词、标签筛选，筛选条件写回 URL，刷新或分享后仍保留。
- **统计 `/stats`**：按年份切换热力图，并统计累计打卡、当前连续天数、历史最长连续天数，以及记录的分类/难度分布。

## API 概览

后端只有 records、checkins 两组资源，外加一个健康检查与一个数据迁移接口。所有请求与响应均为 JSON。

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/health` | 健康检查，返回 `{ "ok": true }` |
| GET | `/api/records` | 全部刷题记录，按 `date`、`createdAt` 倒序 |
| POST | `/api/records` | 新增记录（成功 201），必填字段校验失败返回 400 |
| PUT | `/api/records/:id` | 更新记录；记录不存在返回 404 |
| DELETE | `/api/records/:id` | 删除记录；记录不存在返回 404 |
| GET | `/api/checkins` | 打卡日期数组，元素为 `YYYY-MM-DD` 字符串 |
| POST | `/api/checkins` | 新增打卡（成功 201），重复日期幂等（等价 INSERT IGNORE） |
| DELETE | `/api/checkins/:date` | 取消某天打卡 |
| POST | `/api/migrate` | 批量导入 localStorage 旧数据，幂等，返回实际写入条数 |

## 数据模型

`records` 表（一条刷题记录）：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | varchar(36) PK | 记录 id（前端用 `crypto.randomUUID()` 生成） |
| `title` | varchar(500) NOT NULL | 题目名称 |
| `source` | varchar(100) NOT NULL | 来源（LeetCode / 洛谷 / Codeforces 等，自由填写） |
| `url` | varchar(1000) | 题目链接，可选 |
| `difficulty` | varchar(20) NOT NULL | `easy` / `medium` / `hard` |
| `category` | varchar(20) NOT NULL | `sorting` / `searching` / `dp` / `graph` / `tree` / `other` |
| `tags` | json NOT NULL | 字符串数组 |
| `date` | date NOT NULL（string 模式） | 完成日期 `YYYY-MM-DD`，无时区换算 |
| `note` | text | 解题笔记，支持 Markdown + KaTeX |
| `solved` | boolean NOT NULL，默认 false | `true` 独立解出 / `false` 看了题解 |
| `created_at` | timestamp NOT NULL，默认当前时间 | 创建时间 |

`checkins` 表（每日打卡）：`date`（date，主键，一天最多一条）、`created_at`（timestamp，默认当前时间）。

## 数据备份与恢复

刷题记录（`records`）和打卡（`checkins`）存在本地 MySQL 里，**不会随 git 同步**。换电脑或重装系统后，代码从 GitHub 拉回，数据需要手动恢复。题库（`src/data/problems/*.md`）和前端代码是纯文本，随仓库走。

### 备份（在旧电脑上执行）

推荐直接导出两张表为 JSON：

```bash
# 导出全部记录和打卡（空库也会得到空数组，安全）
curl http://localhost:8787/api/records -o records.json
curl http://localhost:8787/api/checkins -o checkins.json
```

或者用 mysqldump（包含建表语句和数据，适合库级别迁移）：

```bash
mysqldump -u algodaily -p AlgoDaily > algodaily-backup.sql
```

把 `records.json` + `checkins.json` 或 `algodaily-backup.sql` 存到云盘、U 盘或仓库外的私有地方。

### 恢复（在新电脑上执行）

完成"快速开始"的三步（装依赖 → 建库建账号 → 建表 → 启动服务）后，选择一种方式导入：

**方式一：JSON 导入（推荐，幂等）**

```bash
# 用 /api/migrate 接口，重复执行不会产生重复数据
curl -X POST http://localhost:8787/api/migrate \
  -H 'Content-Type: application/json' \
  -d '{"records": [...records.json 数组内容...], "checkins": ["2026-11-06", "2026-11-05"]}'
```

**方式二：mysqldump 导入**

```bash
mysql -u algodaily -p AlgoDaily < algodaily-backup.sql
```

**方式三：前端 localStorage 一键迁移**

浏览器访问首页 `/`，如果 localStorage 里有旧版数据会自动弹出迁移提示，点确认即可批量写入数据库。

### 在另一台电脑完整部署（最短路径）

```bash
# 1. 拉代码
git clone <your-github-repo-url> AlgoDaily && cd AlgoDaily

# 2. 安装依赖（pnpm workspace 含根目录和 server）
pnpm install

# 3. 首次初始化：建库、建专用账号、写入 server/.env
cd server && npx tsx scripts/init.mts && cd ..

# 4. 建表
pnpm db:push

# 5. 启动
pnpm dev

# 6. 打开浏览器 → 恢复数据（备份 JSON 通过 /api/migrate 导入）
```

## 已知限制

- **题库正文大量缺失**：`src/data/problems/` 共 54 篇 Markdown，其中 52 篇只有 frontmatter、正文为空（实测统计）。首页选题只会从正文非空的题目中抽取；若全部为空则退回全量，此时详情页给出「题面待收录」提示与原题链接。
- **没有迁移文件**：`drizzle.config.ts` 的 `out` 指向 `./drizzle`，但该目录并不存在，仓库也未提交任何 SQL 迁移。建表完全依赖 `drizzle-kit push` 按当前 schema 直推，没有版本化迁移、变更追溯与回滚能力。
- **没有测试**：仓库中没有 `*.test.*` / `*.spec.*` 文件，两个 `package.json` 都没有 `test` 脚本，也没有接入 ESLint 等静态检查；`pnpm build` 只做类型检查加打包。
- **端口耦合**：`vite.config.ts` 里的开发代理把 `/api` 固定指向 `http://localhost:8787`。若通过 `PORT` 改了后端端口，需要同步修改代理配置。
- **单用户、无鉴权**：接口没有任何身份校验，默认只在本机开发环境使用，不适合直接暴露到公网。
- **题库原文质量**：题面由脚本导入，个别文件名与 `id` 不完全一致（如 `1866-love-core.md`），排序以 `id` 为准。
