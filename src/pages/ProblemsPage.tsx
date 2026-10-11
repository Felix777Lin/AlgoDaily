import { useEffect, useMemo, useState } from 'react';
import { Empty, Segmented, Select } from 'antd';
import ProblemCard from '../components/ProblemCard';
import { problems } from '../data/problems';
import { CATEGORY_LABELS, type Category, type Difficulty } from '../data/types';
import { useSearchParams } from 'react-router-dom';
import styles from './ProblemsPage.module.css';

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

export default function ProblemsPage() {
  const [searchParams] = useSearchParams();
  const openId = searchParams.get('open');

  const [category, setCategory] = useState<CategoryFilter>('all');
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('all');

  const filtered = useMemo(
    () =>
      problems.filter(
        (p) =>
          (category === 'all' || p.category === category) &&
          (difficulty === 'all' || p.difficulty === difficulty),
      ),
    [category, difficulty],
  );

  // 从今日页「最近 7 天」跳来时，展开并滚动到对应题目
  useEffect(() => {
    if (openId) {
      document
        .getElementById(`problem-${openId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [openId, category, difficulty]);

  return (
    <div>
      <div className={styles.pageHeader}>
        <h2 className={styles.pageTitle}>题库</h2>
        <p className={styles.pageSub}>
          共 {problems.length} 道题目，当前显示 {filtered.length} 道
        </p>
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

      {filtered.length === 0 ? (
        <Empty description="没有符合条件的题目" className={styles.empty} />
      ) : (
        <div className={styles.list}>
          {filtered.map((p) => (
            <div key={p.id} id={`problem-${p.id}`} className={styles.item}>
              <ProblemCard problem={p} defaultOpen={p.id === openId} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
