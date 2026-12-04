import { useEffect, useMemo, useRef, useState } from 'react';
import { Collapse, Empty, Spin } from 'antd';
import { useNavigate } from 'react-router-dom';
import RecordCard from '../components/RecordCard';
import Heatmap from '../components/Heatmap';
import PageHeader from '../components/common/PageHeader';
import PageStatus from '../components/common/PageStatus';
import Panel from '../components/common/Panel';
import type { SolveRecord } from '../data/types';
import { useRecords } from '../hooks/useRecords';
import { countByDate } from '../utils/heatmap';
import { parseDate, todayCn, todayKey } from '../utils/daily';
import styles from './TodayPage.module.css';

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

/** 日期键 → 「10月12日 · 星期一」 */
function dayLabel(dateKey: string): string {
  const d = parseDate(dateKey);
  return `${d.getMonth() + 1}月${d.getDate()}日 · 星期${WEEKDAYS[d.getDay()]}`;
}

/** 无限滚动：初始加载的天数与每次触底增量和均为「有记录的日期组」个数 */
const INITIAL_DAYS = 7;

export default function TodayPage() {
  const navigate = useNavigate();
  const { records, loading, error } = useRecords();
  const today = todayKey();

  // 全部有记录的日期分组（降序），空日期不产生组
  const dayGroups = useMemo(() => {
    const map = new Map<string, SolveRecord[]>();
    for (const r of records) {
      const list = map.get(r.date) ?? [];
      list.push(r);
      map.set(r.date, list);
    }
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [records]);

  // 无限滚动：已展开加载的天数（按「有记录的日期组」计）
  const [visibleCount, setVisibleCount] = useState(INITIAL_DAYS);
  const visibleGroups = dayGroups.slice(0, visibleCount);
  const hasMore = visibleCount < dayGroups.length;

  // 触底哨兵进入视口 → 多加载一天（IntersectionObserver，避免 scroll 监听）
  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) setVisibleCount((c) => c + 1);
      },
      { rootMargin: '240px' }, // 提前预载，滚动到附近就开始加载
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore]);

  // 折叠状态：今天默认展开，其余默认折叠；用户点击可自由切换
  const [activeKeys, setActiveKeys] = useState<string[]>([today]);

  const heatmapCounts = useMemo(() => countByDate(records), [records]);

  if (loading) {
    return <PageStatus loading loadingText="正在加载数据…" />;
  }

  return (
    <div>
      <PageHeader title="刷题记录" sub={todayCn()} />

      <Panel title={`刷题热力图（${today.slice(0, 4)} 年）`} className={styles.heatmapPanel}>
        <Heatmap counts={heatmapCounts} year={Number(today.slice(0, 4))} />
      </Panel>

      <PageStatus error={error} />

      {dayGroups.length === 0 ? (
        <Empty
          description="还没有刷题记录，在 src/data/records 下新增 Markdown 文件后重新构建即可"
          className={styles.empty}
        />
      ) : (
        <Collapse
          ghost
          className={styles.dayCollapse}
          activeKey={activeKeys}
          onChange={(keys) => setActiveKeys(Array.isArray(keys) ? keys : [keys])}
          items={visibleGroups.map(([date, list]) => ({
            key: date,
            label: (
              <span className={styles.dayHead}>
                <span className={date === today ? styles.dayName : `${styles.dayName} ${styles.dayNamePast}`}>
                  {date === today ? '今天' : dayLabel(date)}
                </span>
                <span className={styles.dayCount}>{list.length} 题</span>
              </span>
            ),
            children: (
              <div className={styles.list}>
                {list.map((r) => (
                  <RecordCard
                    key={r.id}
                    record={r}
                    defaultNoteOpen={date === today}
                    onCategoryClick={(c) => navigate(`/archive?cat=${c}`)}
                    onTagClick={(t) => navigate(`/archive?tag=${encodeURIComponent(t)}`)}
                  />
                ))}
              </div>
            ),
          }))}
        />
      )}

      {/* 无限滚动：触底哨兵 + 底部结束语 */}
      {hasMore && <div ref={sentinelRef} className={styles.sentinel}><Spin /></div>}
      {!hasMore && dayGroups.length > 0 && (
        <div className={styles.endMark}>已加载全部 · 共 {records.length} 条记录</div>
      )}
    </div>
  );
}
