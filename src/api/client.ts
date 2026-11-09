import type { SolveRecord } from '../data/types';

/** 统一请求封装：错误时抛出可读文案（页面直接用于 message 提示） */
async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `请求失败（HTTP ${res.status}）`);
  }
  return res.json() as Promise<T>;
}

// —— 刷题记录 ——

export function fetchRecords(): Promise<SolveRecord[]> {
  return api('/api/records');
}

export function createRecord(record: SolveRecord): Promise<void> {
  return api('/api/records', {
    method: 'POST',
    body: JSON.stringify(record),
  });
}

export function updateRecord(record: SolveRecord): Promise<void> {
  return api(`/api/records/${encodeURIComponent(record.id)}`, {
    method: 'PUT',
    // url 可选：编辑时清空会得到 undefined，JSON.stringify 会丢掉该字段，
    // 后端只更新收到的字段 → 旧链接残留。显式传 null 才能真正清空。
    body: JSON.stringify({ ...record, url: record.url ?? null }),
  });
}

export function deleteRecord(id: string): Promise<void> {
  return api(`/api/records/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

// —— 打卡 ——

export function fetchCheckins(): Promise<string[]> {
  return api('/api/checkins');
}

export function addCheckin(dateKey: string): Promise<void> {
  return api('/api/checkins', {
    method: 'POST',
    body: JSON.stringify({ date: dateKey }),
  });
}

export function removeCheckin(dateKey: string): Promise<void> {
  return api(`/api/checkins/${encodeURIComponent(dateKey)}`, { method: 'DELETE' });
}

// —— localStorage 旧数据一次性迁移 ——

const RECORDS_KEY = 'algodaily-records';
const CHECKINS_KEY = 'algodaily-checkins';

interface LocalBackup {
  records: SolveRecord[];
  checkins: string[];
}

/** 读取仍留在浏览器 localStorage 里的旧数据（迁移前的只读检查） */
export function readLocalBackup(): LocalBackup {
  const parse = <T>(key: string): T[] => {
    try {
      const raw = localStorage.getItem(key);
      const list: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? (list as T[]) : [];
    } catch {
      return [];
    }
  };
  return { records: parse<SolveRecord>(RECORDS_KEY), checkins: parse<string>(CHECKINS_KEY) };
}

function clearLocalBackup(): void {
  localStorage.removeItem(RECORDS_KEY);
  localStorage.removeItem(CHECKINS_KEY);
}

export interface MigrateResult {
  records: number;
  checkins: number;
}

/**
 * 把 localStorage 旧数据推给后端（后端幂等：重复执行不会产生重复数据），
 * 成功后清除本地备份。此后数据以数据库为唯一数据源。
 */
export async function migrateLocal(): Promise<MigrateResult> {
  const backup = readLocalBackup();
  const result = await api<MigrateResult>('/api/migrate', {
    method: 'POST',
    body: JSON.stringify(backup),
  });
  clearLocalBackup();
  return result;
}

// —— id 生成（原 utils/records.ts 迁入） ——

export function newRecordId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `r-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
