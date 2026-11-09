import { useCallback, useEffect, useMemo, useState } from 'react';
import { addCheckin, fetchCheckins, removeCheckin } from '../api/client';
import { errMsg } from '../utils/error';
import { computeCheckinStats, type CheckinStats } from '../utils/checkin';
import { todayKey } from '../utils/daily';

/** 打卡记录的页面级状态：从后端数据库读起，toggle 后写回数据库并刷新 */
export function useCheckins() {
  const [checkins, setCheckins] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const list = await fetchCheckins();
      setCheckins(list);
      setError(null);
    } catch (e) {
      setError(errMsg(e, '加载打卡数据失败'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const checked = useMemo(() => new Set(checkins), [checkins]);

  const toggle = useCallback(
    async (dateKey: string) => {
      if (checkins.includes(dateKey)) {
        await removeCheckin(dateKey);
      } else {
        await addCheckin(dateKey);
      }
      await reload();
    },
    [checkins, reload],
  );

  const stats: CheckinStats = useMemo(
    () => computeCheckinStats(checkins, todayKey()),
    [checkins],
  );

  return { checkins, checked, toggle, stats, loading, error };
}
