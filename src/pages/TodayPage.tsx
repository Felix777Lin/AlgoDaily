import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Collapse, Spin } from 'antd';
import { useNavigate } from 'react-router-dom';
import BeijingClock from '../components/BeijingClock';
import RecordCard from '../components/RecordCard';
import PageHeader from '../components/common/PageHeader';
import Panel from '../components/common/Panel';
import type { Category, SolveRecord } from '../data/types';
import { RECORDS } from '../data/records';
import { DATA_REPO_URL } from '../config/navigation';
import { addDays, dayLabel, parseDate, todayKey, WEEKDAYS } from '../utils/daily';
import styles from './TodayPage.module.css';

/** 无限滚动：初始加载的天数与每次触底增量（按自然日计，包含无记录的日子） */
const INITIAL_DAYS = 7;
const LOAD_STEP = 5;

/** 首页标签速览最多展示的标签数，其余引导到归档筛选 */
const MAX_TAGS = 24;

export default function TodayPage() {
  const navigate = useNavigate();
  const records = RECORDS;
  const today = todayKey();

  // 从最早记录日到今天的所有自然日；没有记录的日子也保留，用来展示偷懒提示
  const dayGroups = useMemo(() => {
    const byDate = new Map<string, SolveRecord[]>();
    for (const r of records) {
      const list = byDate.get(r.date) ?? [];
      list.push(r);
      byDate.set(r.date, list);
    }

    const dates = [...byDate.keys()].sort();
    const earliest = dates[0] ?? today;
    const latest = dates[dates.length - 1] ?? today;
    const start = latest > today ? latest : today;
    const end = earliest < today ? earliest : today;

    const groups: { date: string; list: SolveRecord[] }[] = [];
    for (let cursor = start; cursor >= end; cursor = addDays(cursor, -1)) {
      groups.push({ date: cursor, list: byDate.get(cursor) ?? [] });
    }
    return groups;
  }, [records, today]);

  // 数据概览与最近 7 天速览
  const recordedDays = useMemo(
    () => new Set(records.map((r) => r.date)).size,
    [records],
  );
  const recentDays = dayGroups.slice(0, 7);

  // 无限滚动：已展开加载的自然日数
  const [visibleCount, setVisibleCount] = useState(INITIAL_DAYS);
  const visibleGroups = dayGroups.slice(0, visibleCount);
  const hasMore = visibleCount < dayGroups.length;

  // 触底哨兵进入视口 → 批量加载下几天（IntersectionObserver，避免 scroll 监听）
  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) setVisibleCount((c) => c + LOAD_STEP);
      },
      { rootMargin: '240px' }, // 提前预载，滚动到附近就开始加载
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore]);

  // 折叠状态：今天默认展开，其余默认折叠；用户点击可自由切换
  const [activeKeys, setActiveKeys] = useState<string[]>([today]);

  // 速览条点击：展开对应日期并平滑滚动到该日
  const scrollToDay = (date: string) => {
    setActiveKeys((keys) => (keys.includes(date) ? keys : [...keys, date]));
    document.getElementById(`day-${date}`)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  // 稳定的回调，配合 RecordCard 的 memo 避免展开某一天时整列表重渲染
  const handleCategoryClick = useCallback(
    (cat: Category) => navigate(`/archive?cat=${cat}`),
    [navigate],
  );
  const handleTagClick = useCallback(
    (tag: string) => navigate(`/archive?tag=${encodeURIComponent(tag)}`),
    [navigate],
  );

  // 算法标签聚合：同一题内重复标签只计一次，按使用次数降序、同次数按名称排序
  const tagStats = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of records) {
      for (const raw of new Set(r.tags)) {
        const name = raw.trim();
        if (!name) continue;
        counts.set(name, (counts.get(name) ?? 0) + 1);
      }
    }
    const list = [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));
    return {
      list,
      total: list.length,
      usage: list.reduce((sum, item) => sum + item.count, 0),
    };
  }, [records]);
  const shownTags = tagStats.list.slice(0, MAX_TAGS);
  const hiddenTagCount = tagStats.total - shownTags.length;

  return (
    <div>
      <PageHeader
        title="刷题记录"
        sub={
          <span className={styles.headerSub}>
            <span>
              记录每天的算法练习与题解，数据来自{' '}
              <a
                className={styles.headerLink}
                href={DATA_REPO_URL}
                target="_blank"
                rel="noreferrer"
              >
                Daily_Problems
              </a>
              。
            </span>
            <span className={styles.headerStats}>
              已记录 {recordedDays} 天
              <span className={styles.headerDot}>·</span>
              共 {records.length} 题
              <span className={styles.headerDot}>·</span>
              <BeijingClock />
            </span>
          </span>
        }
      />

      <Panel
        title={
          <span className={styles.panelTitle}>
            算法标签
            {tagStats.total > 0 && (
              <span className={styles.panelBadge}>共 {tagStats.total} 个</span>
            )}
          </span>
        }
        className={styles.tagPanel}
      >
        {shownTags.length === 0 ? (
          <p className={styles.tagEmpty}>题解里写上 tags 或算法标签后，这里会自动汇总。</p>
        ) : (
          <>
            <div className={styles.tagCloud}>
              {shownTags.map(({ name, count }, index) => (
                <button
                  key={name}
                  type="button"
                  className={`${styles.tagChip} ${
                    index < 3 ? styles.tagHot : index < 9 ? styles.tagWarm : ''
                  }`}
                  onClick={() => handleTagClick(name)}
                >
                  {name}
                  <span className={styles.tagCount}>{count}</span>
                </button>
              ))}
            </div>
            <p className={styles.tagHint}>
              累计 {tagStats.usage} 次 · 点击标签查看相关题目
              {hiddenTagCount > 0 && ` · 还有 ${hiddenTagCount} 个标签可在归档中筛选`}
            </p>
          </>
        )}
      </Panel>

      {records.length > 0 && (
        <section className={styles.recentStrip} aria-label="最近刷题速览">
          <div className={styles.recentHead}>最近 {recentDays.length} 天</div>
          <div className={styles.recentDays}>
            {recentDays.map(({ date, list }) => {
              const d = parseDate(date);
              const count = list.length;
              return (
                <button
                  key={date}
                  type="button"
                  className={[
                    styles.recentDay,
                    date === today ? styles.recentDayToday : '',
                    count === 0 ? styles.recentDayEmpty : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => scrollToDay(date)}
                  aria-label={`${d.getMonth() + 1}月${d.getDate()}日，${count} 题`}
                >
                  <span className={styles.recentDate}>
                    {d.getMonth() + 1}/{d.getDate()}
                  </span>
                  <span className={styles.recentWeek}>
                    {date === today ? '今天' : `周${WEEKDAYS[d.getDay()]}`}
                  </span>
                  <span className={styles.recentCount}>{count} 题</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {visibleGroups.map(({ date, list }) =>
        list.length === 0 ? (
          <div
            key={date}
            id={`day-${date}`}
            className={`${styles.dayAnchor} ${
              date === today ? `${styles.restDay} ${styles.restToday}` : styles.restDay
            }`}
          >
            <div className={styles.dayHead}>
              <span className={date === today ? styles.dayName : `${styles.dayName} ${styles.dayNamePast}`}>
                {date === today ? '今天' : dayLabel(date)}
              </span>
              <span className={styles.dayCount}>0 题</span>
            </div>
            <p className={styles.restText}>
              {date === today ? '啊哦，今天偷懒了！！！' : '啊哦，这一天偷懒了！！！'}
            </p>
          </div>
        ) : (
          <div key={date} id={`day-${date}`} className={styles.dayAnchor}>
            <Collapse
              ghost
              className={
                date === today ? `${styles.dayCollapse} ${styles.todayCard}` : styles.dayCollapse
              }
            activeKey={activeKeys}
            onChange={(keys) => setActiveKeys(Array.isArray(keys) ? keys : [keys])}
            items={[
              {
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
                        flat
                        onCategoryClick={handleCategoryClick}
                        onTagClick={handleTagClick}
                      />
                    ))}
                  </div>
                ),
              },
              ]}
            />
          </div>
        ),
      )}

      {/* 无限滚动：触底哨兵 + 底部结束语 */}
      {hasMore && <div ref={sentinelRef} className={styles.sentinel}><Spin /></div>}
      {!hasMore && dayGroups.length > 0 && (
        <div className={styles.endMark}>已加载全部 · 共 {records.length} 条记录</div>
      )}
    </div>
  );
}
