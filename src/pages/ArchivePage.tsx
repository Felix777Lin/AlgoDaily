import { useMemo, useState } from 'react';
import { Button, Empty, Segmented, Select } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import RecordCard from '../components/RecordCard';
import RecordFormModal from '../components/RecordFormModal';
import type { Category, Difficulty, SolveRecord } from '../data/types';
import { CATEGORY_LABELS } from '../data/types';
import {
  addRecord,
  deleteRecord,
  getRecords,
  updateRecord,
} from '../utils/records';
import { todayKey } from '../utils/daily';
import styles from './ArchivePage.module.css';

type CategoryFilter = Category | 'all';
type DifficultyFilter = Difficulty | 'all';

const CATEGORY_OPTIONS = [
  { label: '全部', value: 'all' },
  ...Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ label, value })),
];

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
  const [records, setRecords] = useState<SolveRecord[]>(() => getRecords());
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SolveRecord | null>(null);

  const refresh = () => setRecords(getRecords());

  const filtered = useMemo(
    () =>
      records.filter(
        (r) =>
          (category === 'all' || r.category === category) &&
          (difficulty === 'all' || r.difficulty === difficulty),
      ),
    [records, category, difficulty],
  );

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

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h2 className={styles.pageTitle}>归档</h2>
          <p className={styles.pageSub}>
            共 {records.length} 条记录 · 独立解出 {solvedCount} 条
          </p>
        </div>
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
      </div>

      <div className={styles.toolbar}>
        <Segmented
          options={CATEGORY_OPTIONS}
          value={category}
          onChange={(v) => setCategory(v as CategoryFilter)}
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
                  onEdit={(rec) => {
                    setEditing(rec);
                    setModalOpen(true);
                  }}
                  onDelete={(id) => {
                    deleteRecord(id);
                    refresh();
                  }}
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
        onSubmit={(record) => {
          if (editing) {
            updateRecord(record);
          } else {
            addRecord(record);
          }
          refresh();
          setModalOpen(false);
          setEditing(null);
        }}
      />
    </div>
  );
}
