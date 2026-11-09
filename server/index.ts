import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { desc, eq, sql } from 'drizzle-orm';
import { db } from './db/client';
import { PORT } from './db/config';
import { checkins, records } from './db/schema';

const app = new Hono();

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** 轻量校验刷题记录字段（必填项 + 格式），不合法返回错误文案，合法返回 null */
function validateRecord(body: unknown): string | null {
  if (!body || typeof body !== 'object') return '请求体必须是 JSON 对象';
  const r = body as Record<string, unknown>;
  if (typeof r.id !== 'string' || !r.id) return '缺少 id';
  if (typeof r.title !== 'string' || !r.title.trim()) return '缺少 title';
  if (typeof r.source !== 'string' || !r.source) return '缺少 source';
  if (typeof r.difficulty !== 'string' || !r.difficulty) return '缺少 difficulty';
  if (typeof r.category !== 'string' || !r.category) return '缺少 category';
  if (typeof r.date !== 'string' || !DATE_RE.test(r.date)) return 'date 必须是 YYYY-MM-DD 格式';
  if (!Array.isArray(r.tags)) return 'tags 必须是字符串数组';
  if (typeof r.solved !== 'boolean') return 'solved 必须是布尔值';
  return null;
}

// —— 健康检查 ——
app.get('/api/health', (c) => c.json({ ok: true }));

// —— 刷题记录 ——
app.get('/api/records', async (c) => {
  const rows = await db
    .select()
    .from(records)
    .orderBy(desc(records.date), desc(records.createdAt));
  return c.json(rows);
});

app.post('/api/records', async (c) => {
  const body = await c.req.json<Record<string, unknown>>();
  const err = validateRecord(body);
  if (err) return c.json({ error: err }, 400);
  const r = body as never;
  await db.insert(records).values(r);
  return c.json({ ok: true }, 201);
});

app.put('/api/records/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json<Record<string, unknown>>();
  const err = validateRecord({ ...body, id });
  if (err) return c.json({ error: err }, 400);
  const r = body as never;
  const result = await db.update(records).set(r).where(eq(records.id, id));
  if (result[0].affectedRows === 0) return c.json({ error: '记录不存在' }, 404);
  return c.json({ ok: true });
});

app.delete('/api/records/:id', async (c) => {
  const id = c.req.param('id');
  const result = await db.delete(records).where(eq(records.id, id));
  if (result[0].affectedRows === 0) return c.json({ error: '记录不存在' }, 404);
  return c.json({ ok: true });
});

// —— 打卡 ——
app.get('/api/checkins', async (c) => {
  const rows = await db.select().from(checkins).orderBy(checkins.date);
  return c.json(rows.map((row) => row.date));
});

app.post('/api/checkins', async (c) => {
  const body = await c.req.json<{ date?: string }>();
  if (typeof body.date !== 'string' || !DATE_RE.test(body.date)) {
    return c.json({ error: 'date 必须是 YYYY-MM-DD 格式' }, 400);
  }
  // 幂等：主键冲突时把 date 更新为自身（no-op），等价 INSERT IGNORE
  await db
    .insert(checkins)
    .values({ date: body.date })
    .onDuplicateKeyUpdate({ set: { date: sql`checkins.date` } });
  return c.json({ ok: true }, 201);
});

app.delete('/api/checkins/:date', async (c) => {
  const date = c.req.param('date');
  if (!DATE_RE.test(date)) return c.json({ error: 'date 必须是 YYYY-MM-DD 格式' }, 400);
  await db.delete(checkins).where(eq(checkins.date, date));
  return c.json({ ok: true });
});

// —— localStorage 数据一键迁移（幂等：重复执行不会产生重复数据） ——
app.post('/api/migrate', async (c) => {
  const body = await c.req.json<{ records?: unknown[]; checkins?: unknown[] }>();
  const recordList = Array.isArray(body.records) ? body.records : [];
  const checkinList = Array.isArray(body.checkins) ? body.checkins : [];

  for (const item of recordList) {
    const err = validateRecord(item);
    if (err) return c.json({ error: `迁移数据不合法：${err}` }, 400);
  }
  for (const d of checkinList) {
    if (typeof d !== 'string' || !DATE_RE.test(d)) {
      return c.json({ error: `迁移打卡日期不合法：${String(d)}` }, 400);
    }
  }

  let recordCount = 0;
  let checkinCount = 0;
  if (recordList.length > 0) {
    const result = await db
      .insert(records)
      .values(recordList as never[])
      // 幂等：id 冲突时 no-op（等价 INSERT IGNORE），affectedRows 为 0
      .onDuplicateKeyUpdate({ set: { id: sql`records.id` } });
    recordCount = result[0].affectedRows;
  }
  if (checkinList.length > 0) {
    const result = await db
      .insert(checkins)
      .values(checkinList.map((d) => ({ date: d as string })))
      .onDuplicateKeyUpdate({ set: { date: sql`checkins.date` } });
    checkinCount = result[0].affectedRows;
  }
  return c.json({ ok: true, records: recordCount, checkins: checkinCount });
});

// 统一错误兜底：数据库连不上等问题不至于让进程崩掉
app.onError((err, c) => {
  console.error('[API Error]', err);
  return c.json({ error: '服务器内部错误' }, 500);
});

serve({ fetch: app.fetch, port: PORT }, (info) => {
  console.log(`AlgoDaily API 已启动：http://localhost:${info.port}`);
});
