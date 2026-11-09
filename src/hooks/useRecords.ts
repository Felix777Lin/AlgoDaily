/**
 * 刷题记录的页面级状态：加载、CRUD、错误处理。
 * TodayPage 和 ArchivePage 共用，StatsPage 单独处理（需同时拉 checkins）。
 */
import { useCallback, useEffect, useState } from 'react';
import type { SolveRecord } from '../data/types';
import { createRecord, deleteRecord as delApi, fetchRecords, updateRecord } from '../api/client';
import { errMsg } from '../utils/error';

export function useRecords() {
  const [records, setRecords] = useState<SolveRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setRecords(await fetchRecords());
      setError(null);
    } catch (e) {
      setError(errMsg(e, '加载记录失败'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  /** 新建或更新记录，调用方负责关闭 modal */
  const submitRecord = useCallback(
    async (record: SolveRecord, isEdit: boolean) => {
      if (isEdit) await updateRecord(record);
      else await createRecord(record);
      await reload();
    },
    [reload],
  );

  /** 删除记录 */
  const deleteRecord = useCallback(
    async (id: string) => {
      await delApi(id);
      await reload();
    },
    [reload],
  );

  return { records, loading, error, reload, submitRecord, deleteRecord };
}
