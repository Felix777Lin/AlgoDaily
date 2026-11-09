import { defineConfig } from 'drizzle-kit';
import { DB_CONFIG } from './db/config';

// drizzle-kit push 会按 schema 自动在 AlgoDaily 库里建表（库需已存在）
export default defineConfig({
  dialect: 'mysql',
  schema: './db/schema.ts',
  out: './drizzle',
  dbCredentials: DB_CONFIG,
});
