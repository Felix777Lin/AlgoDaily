import { useMemo, useState } from 'react';
import { Segmented } from 'antd';
import Heatmap from '../components/Heatmap';
import EmptyState from '../components/common/EmptyState';
import PageHeader from '../components/common/PageHeader';
import StatCards from '../components/common/StatCards';
import Panel from '../components/common/Panel';
import { RECORDS } from '../data/records';
import { countByDate } from '../utils/heatmap';
import { MONTH_NAMES, addDays, todayKey } from '../utils/daily';
import styles from './StatsPage.module.css';

export default function StatsPage() {
  const records = RECORDS;
  // 'all' 或 'YYYY'
  const [year, setYear] = useState<string>('all');

  // 可选年份（来自数据本身，降序）
  const years = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) set.add(r.date.slice(0, 4));
    return [...set].sort((a, b) => (a < b ? 1 : -1));
  }, [records]);

  // 按年份过滤后的数据
  const scopedRecords = useMemo(
    () => (year === 'all' ? records : records.filter((r) => r.date.startsWith(year))),
    [records, year],
  );
  const sourceCount = new Set(scopedRecords.map((r) => r.source)).size;
  const categoryCount = new Set(scopedRecords.map((r) => r.category)).size;

  // 连续打卡：从今天往前数；今天还没做题时从昨天开始算，避免白天显示中断
  const streak = useMemo(() => {
    const days = new Set(records.map((r) => r.date));
    let cursor = todayKey();
    if (!days.has(cursor)) cursor = addDays(cursor, -1);
    let count = 0;
    while (days.has(cursor)) {
      count += 1;
      cursor = addDays(cursor, -1);
    }
    return count;
  }, [records]);

  // 月度/年度趋势：'all' 按年聚合，选中年份按 12 个月聚合
  const trend = useMemo(() => {
    const buckets = new Map<string, number>();
    if (year === 'all') {
      for (const r of records) {
        const key = r.date.slice(0, 4);
        buckets.set(key, (buckets.get(key) ?? 0) + 1);
      }
      const list = [...buckets.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
      return list.map(([label, count]) => ({ label, count }));
    }
    for (let m = 1; m <= 12; m += 1) buckets.set(String(m).padStart(2, '0'), 0);
    for (const r of scopedRecords) {
      const key = r.date.slice(5, 7);
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
    return MONTH_NAMES.map((label, i) => ({
      label,
      count: buckets.get(String(i + 1).padStart(2, '0')) ?? 0,
    }));
  }, [records, scopedRecords, year]);

  const trendMax = Math.max(1, ...trend.map((t) => t.count));

  // 刷题热力图：每天记录数；「全部」时展示当前自然年，选中年份时展示该年
  const heatmapCounts = useMemo(() => countByDate(records), [records]);
  const heatmapYear = year === 'all' ? new Date().getFullYear() : Number(year);

  return (
    <div>
      <PageHeader
        title="统计"
        sub="刷题数据的可视化概览"
        actions={
          <Segmented
            options={['all', ...years].map((y) => ({
              label: y === 'all' ? '全部' : y,
              value: y,
            }))}
            value={year}
            onChange={(v) => setYear(v as string)}
          />
        }
      />

      <StatCards
        items={[
          { value: streak, label: '连续打卡（天）' },
          { value: scopedRecords.length, label: '刷题总数' },
          { value: sourceCount, label: '题目来源' },
          { value: categoryCount, label: '涉及分类' },
        ]}
      />

      {records.length === 0 ? (
        <EmptyState
          title="还没有统计数据"
          description="添加刷题记录后，这里会自动生成热力图与趋势。"
        />
      ) : (
        <>
          <Panel title={year === 'all' ? '年度刷题趋势' : `${year} 年月度刷题趋势`} className={styles.trendPanel}>
            <div className={styles.chart}>
              {trend.map(({ label, count }) => (
                <div key={label} className={styles.chartCol}>
                  <div className={styles.chartCount}>{count > 0 ? count : ''}</div>
                  <div className={styles.chartBarTrack}>
                    <div
                      className={styles.chartBar}
                      style={{
                        height: `${(count / trendMax) * 100}%`,
                        background: count > 0 ? 'var(--color-primary)' : 'var(--color-fill-quaternary)',
                      }}
                      title={`${label}：${count} 道`}
                    />
                  </div>
                  <div className={styles.chartLabel}>{label}</div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title={`刷题热力图（${heatmapYear} 年）`}>
            <Heatmap counts={heatmapCounts} year={heatmapYear} />
          </Panel>
        </>
      )}
    </div>
  );
}
