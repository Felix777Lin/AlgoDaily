import { useEffect, useMemo, useState } from 'react';
import { Button, Empty, Input, Select, message } from 'antd';
import { PlusOutlined, SearchOutlined, TagsOutlined, AppstoreOutlined } from '@ant-design/icons';
import { useSearchParams } from 'react-router-dom';
import RecordCard from '../components/RecordCard';
import RecordFormModal from '../components/RecordFormModal';
import PageHeader from '../components/common/PageHeader';
import PageStatus from '../components/common/PageStatus';
import type { Category, Difficulty, SolveRecord } from '../data/types';
import { CATEGORY_LABELS } from '../data/types';
import { useRecords } from '../hooks/useRecords';
import { errMsg } from '../utils/error';
import { todayKey } from '../utils/daily';
import styles from './ArchivePage.module.css';

type DifficultyFilter = Difficulty | 'all';

const CATEGORY_OPTIONS = Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ label, value }));

const DIFFICULTY_OPTIONS = [
  { label: '全部难度', value: 'all' },
  { label: '简单', value: 'easy' },
  { label: '中等', value: 'medium' },
  { label: '困难', value: 'hard' },
];

const MONTH_NAMES = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];

function monthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return `${y} 年 ${MONTH_NAMES[m - 1]}`;
}

export default function ArchivePage() {
  const { records, loading, error, submitRecord, deleteRecord } = useRecords();
  const [searchParams, setSearchParams] = useSearchParams();
  // 分类：多选，初始值来自 URL（?cat=dp&cat=graph）
  const [selectedCats, setSelectedCats] = useState<Category[]>(() =>
    searchParams.getAll('cat') as Category[],
  );
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('all');
  const [keyword, setKeyword] = useState('');
  // 标签筛选：初始值来自 URL（今日页点击标签跳转 /archive?tag=xxx）
  const [selectedTags, setSelectedTags] = useState<string[]>(() => searchParams.getAll('tag'));
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SolveRecord | null>(null);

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
        (difficulty === 'all' || r.difficulty === difficulty) &&
        // 标签：须同时包含所有选中标签（AND 语义）
        selectedTags.every((t) => r.tags.includes(t)) &&
        // 关键词：标题 / 标签 / 来源 / 笔记，不区分大小写
        (kw === '' ||
          r.title.toLowerCase().includes(kw) ||
          r.source.toLowerCase().includes(kw) ||
          (r.note ?? '').toLowerCase().includes(kw) ||
          r.tags.some((t) => t.toLowerCase().includes(kw))),
    );
  }, [records, selectedCats, difficulty, selectedTags, keyword]);

  // 全部出现过的标签（去重排序），作为筛选下拉选项
  const tagOptions = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) for (const t of r.tags) set.add(t);
    return [...set].sort((a, b) => a.localeCompare(b)).map((t) => ({ label: t, value: t }));
  }, [records]);

  /** 点击卡片上的标签 = 勾选/取消该筛选 */
  const handleTagClick = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  /** 点击卡片上的分类 = 勾选/取消该筛选 */
  const handleCategoryClick = (cat: Category) => {
    setSelectedCats((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  // 按月份分组，月份降序，组内按日期降序
  const groups = useMemo(() => {
    const map = new Map<string, SolveRecord[]>();
    const sorted = [...filtered].sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return 0;
    });
    for (const r of sorted) {
      const ym = r.date.slice(0, 7);
      const list = map.get(ym) ?? [];
      list.push(r);
      map.set(ym, list);
    }
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [filtered]);

  const solvedCount = records.filter((r) => r.solved).length;

  const handleSubmit = async (record: SolveRecord) => {
    try {
      await submitRecord(record, !!editing);
      setModalOpen(false);
      setEditing(null);
    } catch (e) {
      message.error(errMsg(e, '保存失败'));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteRecord(id);
    } catch (e) {
      message.error(errMsg(e, '删除失败'));
    }
  };

  if (loading) {
    return <PageStatus loading />;
  }

  return (
    <div>
      <PageHeader
        title="归档"
        sub={`共 ${records.length} 条记录 · 独立解出 ${solvedCount} 条`}
        actions={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            添加记录
          </Button>
        }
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
        <Select
          options={DIFFICULTY_OPTIONS}
          value={difficulty}
          onChange={(v) => setDifficulty(v as DifficultyFilter)}
          className={styles.difficultySelect}
        />
      </div>

      {groups.length === 0 ? (
        <Empty
          description="还没有归档记录，做完题后点「添加记录」归档"
          className={styles.empty}
        />
      ) : (
        groups.map(([ym, list]) => (
          <section key={ym} className={styles.monthGroup}>
            <h3 className={styles.monthTitle}>
              {monthLabel(ym)}
              <span className={styles.monthCount}>{list.length} 条</span>
            </h3>
            <div className={styles.list}>
              {list.map((r) => (
                <RecordCard
                  key={r.id}
                  record={r}
                  onCategoryClick={handleCategoryClick}
                  onTagClick={handleTagClick}
                  onEdit={(rec) => {
                    setEditing(rec);
                    setModalOpen(true);
                  }}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          </section>
        ))
      )}

      <RecordFormModal
        open={modalOpen}
        initial={editing}
        defaultDate={todayKey()}
        onCancel={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
