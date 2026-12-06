import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, Spin } from 'antd';
import { CalendarOutlined, FolderOpenOutlined, TagsOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import BeijingClock from '../components/BeijingClock';
import RecordCard from '../components/RecordCard';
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

  const recordsByDate = useMemo(() => {
    const map = new Map<string, SolveRecord[]>();
    for (const r of records) {
      const list = map.get(r.date) ?? [];
      list.push(r);
      map.set(r.date, list);
    }
    return map;
  }, [records]);

  // 从最早记录日到今天的所有自然日；没有记录的日子也保留，用来展示偷懒提示
  const dayGroups = useMemo(() => {
    const dates = [...recordsByDate.keys()].sort();
    const earliest = dates[0] ?? today;
    const latest = dates[dates.length - 1] ?? today;
    const start = latest > today ? latest : today;
    const end = earliest < today ? earliest : today;

    const groups: { date: string; list: SolveRecord[] }[] = [];
    for (let cursor = start; cursor >= end; cursor = addDays(cursor, -1)) {
      groups.push({ date: cursor, list: recordsByDate.get(cursor) ?? [] });
    }
    return groups;
  }, [recordsByDate, today]);

  // 数据概览与最近 7 天速览（固定 7 天，包含无记录的日子）
  const recordedDays = useMemo(() => recordsByDate.size, [recordsByDate]);
  const recentDays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const date = addDays(today, -i);
        return { date, list: recordsByDate.get(date) ?? [] };
      }),
    [recordsByDate, today],
  );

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

  // 速览条点击：平滑滚动到对应日期
  const scrollToDay = (date: string) => {
    document.getElementById(`day-${date}`)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const scrollToTags = () => {
    document.getElementById('tag-panel')?.scrollIntoView({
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
      <header className={styles.hero}>
        <h1 className={styles.heroTitle}>AlgoDaily 的每日算法题</h1>
        <p className={styles.heroDesc}>
          完整题面 · 思路 · 题解，直接在网页上阅读。每天记录算法练习，数据自动同步自{' '}
          <a
            className={styles.headerLink}
            href={DATA_REPO_URL}
            target="_blank"
            rel="noreferrer"
          >
            GitHub 数据仓库
          </a>
          。
        </p>
        <div className={`${styles.headerStats} ${styles.heroMeta}`}>
          已记录 {recordedDays} 天
          <span className={styles.headerDot}>·</span>
          共 {records.length} 题
          <span className={styles.headerDot}>·</span>
          <BeijingClock />
        </div>
        <div className={styles.heroActions}>
          <Button
            type="primary"
            icon={<FolderOpenOutlined />}
            onClick={() => navigate('/archive')}
          >
            浏览历史归档
          </Button>
          <Button icon={<TagsOutlined />} onClick={scrollToTags}>
            按算法标签筛选
          </Button>
        </div>
      </header>

      {records.length > 0 && (
        <section className={styles.recentStrip} aria-label="最近刷题速览">
          <div className={styles.recentHead}>
            <CalendarOutlined aria-hidden="true" />
            <span>最近 7 天</span>
          </div>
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
                    {`周${WEEKDAYS[d.getDay()]}`}
                  </span>
                  <span className={styles.recentCount}>{count} 题</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <Panel
        id="tag-panel"
        title={
          <span className={styles.panelTitle}>
            按算法标签筛选
            {tagStats.total > 0 && (
              <span className={styles.panelBadge}>共 {tagStats.total} 个</span>
            )}
          </span>
        }
        className={styles.tagPanel}
      >
        {shownTags.length === 0 ? (
          <p className={styles.tagEmpty}>
            题解里写上 tags 或算法标签后，这里会自动汇总，点击标签即可筛选相关题目。
          </p>
        ) : (
          <>
            <p className={styles.tagIntro}>想找某类算法？点击下方标签，即可筛选对应题目。</p>
            <div className={styles.tagCloud}>
              {shownTags.map(({ name, count }) => (
                <button
                  key={name}
                  type="button"
                  className={styles.tagChip}
                  onClick={() => handleTagClick(name)}
                >
                  {name}
                  <span className={styles.tagCount}>{count}</span>
                </button>
              ))}
            </div>
            <p className={styles.tagHint}>
              累计 {tagStats.usage} 次
              {hiddenTagCount > 0 && ` · 还有 ${hiddenTagCount} 个标签可在归档中筛选`}
            </p>
          </>
        )}
      </Panel>

      {visibleGroups.map(({ date, list }) =>
        list.length === 0 ? (
          <div
            key={date}
            id={`day-${date}`}
            className={`${styles.dayAnchor} ${styles.restDay}`}
          >
            <div className={styles.dayHead}>
              <span className={styles.dayName}>
                {dayLabel(date)}
              </span>
              <span className={styles.dayCount}>0 题</span>
            </div>
            <p className={styles.restText}>啊哦，这一天偷懒了！！！</p>
          </div>
        ) : (
          <div
            key={date}
            id={`day-${date}`}
            className={`${styles.dayAnchor} ${styles.dayGroup}`}
          >
            <div className={styles.dayHead}>
              <span className={styles.dayName}>
                {dayLabel(date)}
              </span>
              <span className={styles.dayCount}>{list.length} 题</span>
            </div>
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
