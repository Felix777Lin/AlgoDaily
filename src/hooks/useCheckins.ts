import { useCallback, useMemo, useState } from 'react';
import { checkIn, getCheckinStats, getCheckins, uncheckIn, type CheckinStats } from '../utils/checkin';
import { todayKey } from '../utils/daily';

/** 打卡记录的页面级状态：从 localStorage 读起，toggle 后同步写回 */
export function useCheckins() {
  const [checkins, setCheckins] = useState<string[]>(() => getCheckins());

  const checked = useMemo(() => new Set(checkins), [checkins]);

  const toggle = useCallback((dateKey: string) => {
    if (getCheckins().includes(dateKey)) {
      uncheckIn(dateKey);
    } else {
      checkIn(dateKey);
    }
    setCheckins(getCheckins());
  }, []);

  const stats: CheckinStats = useMemo(
    () => getCheckinStats(todayKey()),
    [checkins],
  );

  return { checkins, checked, toggle, stats };
}
