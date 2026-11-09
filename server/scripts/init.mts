/**
 * 首次初始化向导（交互式，仅首次运行）：
 *   1. 创建 AlgoDaily 数据库（utf8mb4）
 *   2. 创建应用专用账号 algodaily（单独数据源，仅授权该库）
 *   3. 把应用账号密码写入 server/.env（该文件不会进 git）
 *
 * 运行方式：在 server 目录执行  npx tsx scripts/init.mts
 * 密码在你自己的终端里输入，不经过任何代码或聊天记录。
 */
import * as readline from 'node:readline';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, '..', '.env');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q: string) => new Promise<string>((r) => rl.question(q, r));

const rootPwd = (await ask('请输入 MySQL root 密码：')).trim();
const appPwd = (await ask('请输入应用账号 algodaily 的密码：')).trim();
rl.close();

if (!rootPwd || !appPwd) {
  console.error('✗ 两个密码都不能为空');
  process.exit(1);
}

const host = '127.0.0.1';
const port = 3306;
const dbName = 'AlgoDaily';
const appUser = 'algodaily';

// 1. root 连接
const conn = await mysql
  .createConnection({ host, port, user: 'root', password: rootPwd })
  .catch((e) => {
    console.error('✗ root 连接失败，请检查密码是否正确：', e.message);
    process.exit(1);
  });

// 2. 建库
await conn.query(
  `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
);
console.log(`✓ 数据库 ${dbName} 已就绪（utf8mb4）`);

// 3. 建专用账号（先删后建，保证密码同步）+ 仅授权该库
// 用户名与 host 是代码常量（非外部输入），直接拼接；MySQL 的 CREATE USER/GRANT
// 对标识符占位符支持不可靠，只有密码（字符串字面量）可用 ? 参数化
for (const h of ['localhost', '127.0.0.1']) {
  await conn.query(`DROP USER IF EXISTS '${appUser}'@'${h}'`);
  await conn.query(`CREATE USER '${appUser}'@'${h}' IDENTIFIED BY ?`, [appPwd]);
  await conn.query(`GRANT ALL PRIVILEGES ON \`${dbName}\`.* TO '${appUser}'@'${h}'`, [appPwd]);
}
await conn.query('FLUSH PRIVILEGES');
console.log(`✓ 专用账号 ${appUser} 已创建（单独数据源，仅授权 ${dbName} 库）`);
await conn.end();

// 4. 用应用账号验证连接（与后端运行时完全一致的方式）
const verify = await mysql
  .createConnection({ host, port, user: appUser, password: appPwd, database: dbName })
  .catch((e) => {
    console.error('✗ 应用账号连接验证失败：', e.message);
    process.exit(1);
  });
const [rows] = await verify.query('SELECT DATABASE() AS db, VERSION() AS version');
console.log('✓ 应用账号连接验证通过：', rows);
await verify.end();

// 5. 把应用账号密码写进 server/.env（root 密码不落盘）
let env = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
if (/^DB_PASSWORD=.*$/m.test(env)) {
  env = env.replace(/^DB_PASSWORD=.*$/m, `DB_PASSWORD=${appPwd}`);
} else {
  env += `\nDB_PASSWORD=${appPwd}\n`;
}
fs.writeFileSync(envPath, env, 'utf8');
console.log('✓ 应用账号密码已写入 server/.env（已被 .gitignore 排除，不会进 git）');

console.log('\n初始化全部完成！回到对话里说一声，我来建表并启动服务。');
