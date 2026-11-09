import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { DB_CONFIG } from './config';
import * as schema from './schema';

export const pool = mysql.createPool({
  ...DB_CONFIG,
  charset: 'utf8mb4',
  connectionLimit: 5,
  // 日期一律以字符串返回（DATE → 'YYYY-MM-DD'），禁止 mysql2 自动转 Date 对象，
  // 从根上消除任何时区换算：库里存什么，前端就拿到什么
  dateStrings: true,
});

export const db = drizzle(pool, { schema, mode: 'default' });
