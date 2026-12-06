import type { SolveRecord } from './types';

type NoteModule = { NOTES: Record<string, string> };

/**
 * 题解按月份拆成独立模块，只有打开题解时才加载对应月份，
 * 避免所有题解正文都进入首页主包。
 */
const NOTE_MODULES = import.meta.glob<NoteModule>('./generated/notes/*.ts');
const cache = new Map<string, Record<string, string>>();

/** 同步读取已缓存的题解；对应月份还没加载过时返回 undefined */
export function getCachedNote(record: SolveRecord): string | undefined {
  if (!record.hasNote) return '';
  const notes = cache.get(record.date.slice(0, 7));
  return notes ? notes[record.id] ?? '' : undefined;
}

export async function loadNote(record: SolveRecord): Promise<string> {
  if (!record.hasNote) return '';

  const month = record.date.slice(0, 7);
  const importer = NOTE_MODULES[`./generated/notes/${month}.ts`];
  if (!importer) return '';

  let notes = cache.get(month);
  if (!notes) {
    notes = (await importer()).NOTES;
    cache.set(month, notes);
  }
  return notes[record.id] ?? '';
}
