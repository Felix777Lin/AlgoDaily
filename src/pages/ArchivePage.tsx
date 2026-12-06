import { useEffect, useMemo, useState } from 'react';
import { Drawer, Empty, Input, Select } from 'antd';
import {
  AppstoreOutlined,
  BookOutlined,
  RightOutlined,
  SearchOutlined,
  TagsOutlined,
} from '@ant-design/icons';
import { Link, useSearchParams } from 'react-router-dom';
import NoteContent from '../components/NoteContent';
import DifficultyTag from '../components/common/DifficultyTag';
import PageHeader from '../components/common/PageHeader';
import type { Category, SolveRecord } from '../data/types';
import { CATEGORY_LABELS } from '../data/types';
import { problemPath } from '../config/navigation';
import { fullDate, monthLabel } from '../utils/daily';
import { RECORDS } from '../data/records';
import styles from './ArchivePage.module.css';

const CATEGORY_OPTIONS = Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ label, value }));

/** 日期行内的一道题：题名进入可分享的详情页；日期和行尾箭头仍提供快速预览 */
function ProblemItem({ record }: { record: SolveRecord }) {
  return (
    <Link
      className={styles.problemItem}
      to={problemPath(record.id)}
      title={`查看 ${record.title} 的题解详情`}
    >
      <span className={styles.problemTitle}>{record.title}</span>
      <DifficultyTag record={record} size="sm" />
    </Link>
  );
}

export default function ArchivePage() {
  const records = RECORDS;
  const [searchParams, setSearchParams] = useSearchParams();
  // 分类：多选，初始值来自 URL（?cat=dp&cat=graph）
  const [selectedCats, setSelectedCats] = useState<Category[]>(() =>
    searchParams.getAll('cat') as Category[],
  );
  const [keyword, setKeyword] = useState('');
  // 标签筛选：初始值来自 URL（今日页点击标签跳转 /archive?tag=xxx）
  const [selectedTags, setSelectedTags] = useState<string[]>(() => searchParams.getAll('tag'));
  const [drawer, setDrawer] = useState<SolveRecord | null>(null);
  // 同一天多于一道题时，日期列/行尾箭头先打开当天的题目列表
  const [dayDrawer, setDayDrawer] = useState<{ date: string; list: SolveRecord[] } | null>(null);

  const openDay = (date: string, list: SolveRecord[]) => {
    if (list.length === 1) {
      setDrawer(list[0]);
    } else {
      setDayDrawer({ date, list });
    }
  };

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
        // 关键词：标题 / 标签 / 来源（题解按需加载，不参与搜索）
        (kw === '' ||
          r.title.toLowerCase().includes(kw) ||
          r.id.toLowerCase().includes(kw) ||
          r.source.toLowerCase().includes(kw) ||
          r.tags.some((t) => t.toLowerCase().includes(kw))),
    );
  }, [records, selectedCats, selectedTags, keyword]);

  // 全部出现过的标签（去重排序），作为筛选下拉选项
  const tagOptions = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) for (const t of r.tags) set.add(t);
    return [...set].sort((a, b) => a.localeCompare(b)).map((t) => ({ label: t, value: t }));
  }, [records]);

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

  const recordedDays = useMemo(() => new Set(records.map((r) => r.date)).size, [records]);
  const solvedCount = records.filter((r) => r.solved).length;

  return (
    <div>
      <PageHeader
        title="归档"
        sub={`共收录 ${recordedDays} 天 · ${records.length} 条记录${
          solvedCount > 0 ? ` · 独立解出 ${solvedCount} 条` : ''
        }`}
      />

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
          placeholder="搜索题名 / 题号 / 标签 / 来源"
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
          description={
            records.length === 0
              ? '还没有归档记录，添加刷题记录后这里会自动出现'
              : '没有符合筛选条件的记录，换个条件试试'
          }
          className={styles.empty}
        />
      ) : (
        monthGroups.map(({ month, count, days }) => (
          <section key={month} className={styles.monthGroup}>
            <div className={styles.monthHeader}>
              <h3 className={styles.monthTitle}>{monthLabel(month)}</h3>
              <span className={styles.monthCount}>
                {days.length} 天 · {count} 题
              </span>
            </div>

            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">日期</th>
                  <th scope="col">题目</th>
                  <th scope="col" aria-label="操作" />
                </tr>
              </thead>
              <tbody>
                {days.map(([date, list]) => (
                  <tr key={date}>
                    <td>
                      <button
                        type="button"
                        className={styles.dateButton}
                        onClick={() => openDay(date, list)}
                        title={`查看 ${fullDate(date)} 的题解`}
                      >
                        <span className={styles.dateMain}>{fullDate(date)}</span>
                      </button>
                    </td>
                    <td>
                      <div className={styles.problemList}>
                        {list.map((record) => (
                          <ProblemItem key={record.id} record={record} />
                        ))}
                      </div>
                    </td>
                    <td className={styles.actionCell}>
                      <button
                        type="button"
                        className={styles.rowAction}
                        onClick={() => openDay(date, list)}
                        aria-label={`查看 ${fullDate(date)} 的题解`}
                      >
                        <RightOutlined />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))
      )}

      <Drawer
        open={drawer !== null}
        onClose={() => setDrawer(null)}
        width="min(720px, 100vw)"
        title={drawer ? `题解 · ${drawer.title}` : ''}
        extra={
          drawer ? (
            <Link to={problemPath(drawer.id)}>完整详情</Link>
          ) : undefined
        }
      >
        {drawer && <NoteContent key={drawer.id} record={drawer} />}
      </Drawer>

      <Drawer
        open={dayDrawer !== null}
        onClose={() => setDayDrawer(null)}
        width="min(420px, 100vw)"
        title={dayDrawer ? `${fullDate(dayDrawer.date)} · ${dayDrawer.list.length} 题` : ''}
      >
        <div className={styles.dayDrawerList}>
          {dayDrawer?.list.map((record) => (
            <button
              key={record.id}
              type="button"
              className={styles.dayDrawerItem}
              onClick={() => {
                setDayDrawer(null);
                setDrawer(record);
              }}
            >
              <span className={styles.problemTitle}>{record.title}</span>
              <DifficultyTag record={record} size="sm" />
              <BookOutlined className={styles.problemIcon} />
            </button>
          ))}
        </div>
      </Drawer>
    </div>
  );
}
