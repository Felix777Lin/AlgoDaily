import type { SolveRecord } from '../data/types';

const STORAGE_KEY = 'algodaily-records';

/** 读取全部刷题记录 */
export function getRecords(): SolveRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? (list as SolveRecord[]) : [];
  } catch {
    return [];
  }
}

function saveRecords(list: SolveRecord[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

export function addRecord(record: SolveRecord): void {
  saveRecords([record, ...getRecords()]);
}

export function updateRecord(record: SolveRecord): void {
  saveRecords(getRecords().map((r) => (r.id === record.id ? record : r)));
}

export function deleteRecord(id: string): void {
  saveRecords(getRecords().filter((r) => r.id !== id));
}

export function newRecordId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `r-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
