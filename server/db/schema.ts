import { boolean, date, json, mysqlTable, text, timestamp, varchar } from 'drizzle-orm/mysql-core';

/**
 * 刷题记录表 —— 对齐前端 SolveRecord（src/data/types.ts）。
 * date 用 DATE 类型（'YYYY-MM-DD' 字符串），与前端日期键模型一致，无时区换算。
 */
export const records = mysqlTable('records', {
  id: varchar('id', { length: 36 }).primaryKey(),
  title: varchar('title', { length: 500 }).notNull(),
  source: varchar('source', { length: 100 }).notNull(),
  url: varchar('url', { length: 1000 }),
  difficulty: varchar('difficulty', { length: 20 }).notNull(),
  category: varchar('category', { length: 20 }).notNull(),
  tags: json('tags').$type<string[]>().notNull(),
  // 显式 string 模式：驱动层 dateStrings 返回 'YYYY-MM-DD'，直接透传，绝不转 Date
  date: date('date', { mode: 'string' }).notNull(),
  note: text('note'),
  solved: boolean('solved').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

/** 打卡表 —— 每个日期一行，date 即主键（一天最多一条） */
export const checkins = mysqlTable('checkins', {
  date: date('date', { mode: 'string' }).primaryKey(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});
