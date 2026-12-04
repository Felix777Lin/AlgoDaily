import { useEffect, useMemo, useState } from 'react';
import { Button, Drawer, Empty, Input, Select, Timeline } from 'antd';
import {
  AppstoreOutlined,
  BookOutlined,
  CodeOutlined,
  ExportOutlined,
  SearchOutlined,
  TagsOutlined,
} from '@ant-design/icons';
import { useSearchParams } from 'react-router-dom';
import CodeViewer from '../components/CodeViewer';
import Markdown from '../components/Markdown';
import PageHeader from '../components/common/PageHeader';
import PageStatus from '../components/common/PageStatus';
import type { Category, SolveRecord } from '../data/types';
import { CATEGORY_LABELS } from '../data/types';
import { useRecords } from '../hooks/useRecords';
import styles from './ArchivePage.module.css';

const CATEGORY_OPTIONS = Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ label, value }));

const MONTH_NAMES = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

function monthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return `${y} 年 ${MONTH_NAMES[m - 1]}`;
}

/** 2026-12-04 → 12月4日 · 周五 */
function dateLabel(dateKey: string): string {
  const d = new Date(`${dateKey}T00:00:00`);
  return `${d.getMonth() + 1}月${d.getDate()}日 · 周${WEEKDAYS[d.getDay()]}`;
}

interface DrawerState {
  record: SolveRecord;
  kind: 'code' | 'note';
}

interface RowProps {
  record: SolveRecord;
  onCategoryClick: (cat: Category) => void;
  onTagClick: (tag: string) => void;
  onOpen: (record: SolveRecord, kind: DrawerState['kind']) => void;
}

/** 时间线内的单条紧凑记录 */
function RecordRow({ record, onCategoryClick, onTagClick, onOpen }: RowProps) {
  return (
    <div className={styles.row}>
      <div className={styles.rowMain}>
        {record.url ? (
          <a href={record.url} target="_blank" rel="noreferrer" className={styles.rowTitle}>
            {record.title}
            <ExportOutlined className={styles.externalIcon} />
          </a>
        ) : (
          <span className={styles.rowTitle}>{record.title}</span>
        )}
        <span className={styles.source}>{record.source}</span>
        {record.category !== 'other' && (
          <button
            type="button"
            className={styles.chip}
            onClick={() => onCategoryClick(record.category)}
          >
            {CATEGORY_LABELS[record.category]}
          </button>
        )}
        {record.tags.map((tag) => (
          <button
            key={tag}
            type="button"
            className={styles.chip}
            onClick={() => onTagClick(tag)}
          >
            {tag}
          </button>
        ))}
        {typeof record.solved === 'boolean' && (
          <span className={record.solved ? styles.solved : styles.reviewed}>
            {record.solved ? '独立' : '题解'}
          </span>
        )}
      </div>
      <div className={styles.rowActions}>
        {record.note && (
          <Button
            type="text"
            size="small"
            icon={<BookOutlined />}
            onClick={() => onOpen(record, 'note')}
          >
            笔记
          </Button>
        )}
        {record.codeUrl && (
          <Button
            type="text"
            size="small"
            icon={<CodeOutlined />}
            onClick={() => onOpen(record, 'code')}
          >
            代码
          </Button>
        )}
      </div>
    </div>
  );
}

export default function ArchivePage() {
  const { records, loading, error } = useRecords();
  const [searchParams, setSearchParams] = useSearchParams();
  // 分类：多选，初始值来自 URL（?cat=dp&cat=graph）
  const [selectedCats, setSelectedCats] = useState<Category[]>(() =>
    searchParams.getAll('cat') as Category[],
  );
  const [keyword, setKeyword] = useState('');
  // 标签筛选：初始值来自 URL（今日页点击标签跳转 /archive?tag=xxx）
  const [selectedTags, setSelectedTags] = useState<string[]>(() => searchParams.getAll('tag'));
  const [drawer, setDrawer] = useState<DrawerState | null>(null);

  // 筛选变化写回 URL，刷新/分享后仍保留筛选
  useEffect(() => {
    const params = new URLSearchParams();
    selectedCats.forEach((c) => params.append('cat', c));
    selectedTags.forEach((t) => params.append('tag', t));
    setSearchParams(params);
  }, [selectedCats, selectedTags, setSearchParams]);

  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return records.filter(
      (r) =>
        // 分类：多选 OR（只要命中一个即保留；空数组 = 全部）
        (selectedCats.length === 0 || selectedCats.includes(r.category)) &&
        // 标签：须同时包含所有选中标签（AND 语义）
        selectedTags.every((t) => r.tags.includes(t)) &&
        // 关键词：标题 / 标签 / 来源 / 笔记，不区分大小写
        (kw === '' ||
          r.title.toLowerCase().includes(kw) ||
          r.source.toLowerCase().includes(kw) ||
          (r.note ?? '').toLowerCase().includes(kw) ||
          r.tags.some((t) => t.toLowerCase().includes(kw))),
    );
  }, [records, selectedCats, selectedTags, keyword]);

  // 全部出现过的标签（去重排序），作为筛选下拉选项
  const tagOptions = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) for (const t of r.tags) set.add(t);
    return [...set].sort((a, b) => a.localeCompare(b)).map((t) => ({ label: t, value: t }));
  }, [records]);

  /** 点击记录上的标签 = 勾选/取消该筛选 */
  const handleTagClick = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  /** 点击记录上的分类 = 勾选/取消该筛选 */
  const handleCategoryClick = (cat: Category) => {
    setSelectedCats((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  // 按月份分组，月份降序；组内再按日期分组，日期降序
  const monthGroups = useMemo(() => {
    const sorted = [...filtered].sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return a.title.localeCompare(b.title);
    });
    const months = new Map<string, Map<string, SolveRecord[]>>();
    for (const r of sorted) {
      const ym = r.date.slice(0, 7);
      const days = months.get(ym) ?? new Map<string, SolveRecord[]>();
      const list = days.get(r.date) ?? [];
      list.push(r);
      days.set(r.date, list);
      months.set(ym, days);
    }
    return [...months.entries()]
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .map(([ym, days]) => ({
        month: ym,
        count: [...days.values()].reduce((n, list) => n + list.length, 0),
        days: [...days.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)),
      }));
  }, [filtered]);

  const solvedCount = records.filter((r) => r.solved).length;

  if (loading) {
    return <PageStatus loading />;
  }

  return (
    <div>
      <PageHeader
        title="归档"
        sub={`共 ${records.length} 条记录 · 独立解出 ${solvedCount} 条`}
      />

      <PageStatus error={error} />

      <div className={styles.toolbar}>
        <Select
          mode="multiple"
          allowClear
          prefix={<AppstoreOutlined />}
          placeholder="按分类筛选"
          options={CATEGORY_OPTIONS}
          value={selectedCats}
          onChange={(v) => setSelectedCats(v as Category[])}
          maxTagCount="responsive"
          className={styles.catSelect}
        />
        <Input
          allowClear
          prefix={<SearchOutlined />}
          placeholder="搜索标题 / 标签 / 来源 / 笔记"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          className={styles.searchInput}
        />
        <Select
          mode="multiple"
          allowClear
          prefix={<TagsOutlined />}
          placeholder="按标签筛选"
          options={tagOptions}
          value={selectedTags}
          onChange={(v) => setSelectedTags(v as string[])}
          maxTagCount="responsive"
          className={styles.tagSelect}
        />
      </div>

      {monthGroups.length === 0 ? (
        <Empty
          description="还没有归档记录，添加刷题记录后这里会自动出现"
          className={styles.empty}
        />
      ) : (
        monthGroups.map(({ month, count, days }) => (
          <section key={month} className={styles.monthGroup}>
            <h3 className={styles.monthTitle}>
              {monthLabel(month)}
              <span className={styles.monthCount}>{count} 条</span>
            </h3>
            <Timeline
              className={styles.timeline}
              items={days.map(([date, list]) => ({
                color: 'blue',
                children: (
                  <div key={date} className={styles.dayBlock}>
                    <div className={styles.dayHead}>
                      <span className={styles.dayDate}>{dateLabel(date)}</span>
                      <span className={styles.dayCount}>{list.length} 题</span>
                    </div>
                    <div className={styles.rows}>
                      {list.map((record) => (
                        <RecordRow
                          key={record.id}
                          record={record}
                          onCategoryClick={handleCategoryClick}
                          onTagClick={handleTagClick}
                          onOpen={(r, kind) => setDrawer({ record: r, kind })}
                        />
                      ))}
                    </div>
                  </div>
                ),
              }))}
            />
          </section>
        ))
      )}

      <Drawer
        open={drawer !== null}
        onClose={() => setDrawer(null)}
        width={720}
        title={
          drawer
            ? `${drawer.kind === 'code' ? '解题代码' : '我的笔记'} · ${drawer.record.title}`
            : ''
        }
      >
        {drawer?.kind === 'code' && drawer.record.codeUrl && (
          <CodeViewer url={drawer.record.codeUrl} />
        )}
        {drawer?.kind === 'note' && drawer.record.note && (
          <Markdown content={drawer.record.note} />
        )}
      </Drawer>
    </div>
  );
}
