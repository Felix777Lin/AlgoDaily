import { useMemo, useState } from 'react';
import { Empty, Segmented } from 'antd';
import Heatmap from '../components/Heatmap';
import PageHeader from '../components/common/PageHeader';
import StatCards from '../components/common/StatCards';
import Panel from '../components/common/Panel';
import type { Category } from '../data/types';
import { CATEGORY_LABELS } from '../data/types';
import { RECORDS } from '../data/records';
import { countByDate } from '../utils/heatmap';
import styles from './StatsPage.module.css';

const MONTH_NAMES = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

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
  const solvedCount = scopedRecords.filter((r) => r.solved).length;
  const sourceCount = new Set(scopedRecords.map((r) => r.source)).size;
  const categoryCount = new Set(scopedRecords.map((r) => r.category)).size;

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

  // 分类分布（范围内）
  const categoryRows = useMemo(() => {
    const counts = new Map<Category, number>();
    for (const r of scopedRecords) {
      counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
    }
    const rows = Object.entries(CATEGORY_LABELS).map(([key, label]) => ({
      key,
      label,
      count: counts.get(key as Category) ?? 0,
    }));
    return rows.sort((a, b) => b.count - a.count);
  }, [scopedRecords]);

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
          { value: scopedRecords.length, label: '刷题总数' },
          { value: solvedCount, label: '独立解出' },
          { value: sourceCount, label: '题目来源' },
          { value: categoryCount, label: '涉及分类' },
        ]}
      />

      {records.length === 0 ? (
        <Empty description="还没有数据，添加刷题记录后这里会自动统计" className={styles.empty} />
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

          <Panel title="分类分布" className={styles.distPanel}>
            {categoryRows.map(({ key, label, count }) => (
              <div key={key} className={styles.distRow}>
                <span className={styles.distLabel}>{label}</span>
                <div className={styles.distTrack}>
                  <div
                    className={styles.distBar}
                    style={{
                      width: scopedRecords.length > 0 ? `${(count / scopedRecords.length) * 100}%` : '0%',
                      background: 'var(--color-primary)',
                    }}
                  />
                </div>
                <span className={styles.distCount}>{count}</span>
              </div>
            ))}
          </Panel>

          <Panel title={`刷题热力图（${heatmapYear} 年）`}>
            <Heatmap counts={heatmapCounts} year={heatmapYear} />
          </Panel>
        </>
      )}
    </div>
  );
}
