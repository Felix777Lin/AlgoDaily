import 'dotenv/config';

/**
 * MySQL 连接配置：从 server/.env 读取（该文件不进 git）。
 */
export const DB_CONFIG = {
  host: process.env.DB_HOST ?? '127.0.0.1',
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER ?? 'algodaily',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME ?? 'AlgoDaily',
};

/** 服务器监听端口 */
export const PORT = Number(process.env.PORT ?? 8787);
