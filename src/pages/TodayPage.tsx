import { Button, Empty, Tag } from 'antd';
import { CheckCircleFilled, RollbackOutlined, ThunderboltFilled } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import ProblemCard from '../components/ProblemCard';
import { problems } from '../data/problems';
import { DIFFICULTY_COLORS, DIFFICULTY_LABELS } from '../data/types';
import { useCheckins } from '../hooks/useCheckins';
import { dateKeyBefore, pickDailyProblem, todayKey } from '../utils/daily';
import styles from './TodayPage.module.css';

function formatTodayCn(): string {
  const d = new Date();
  const weekday = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日 · 星期${weekday}`;
}

export default function TodayPage() {
  const navigate = useNavigate();
  const { checked, toggle } = useCheckins();
  const today = todayKey();

  if (problems.length === 0) {
    return <Empty description="题库准备中，敬请期待" className={styles.empty} />;
  }

  const daily = pickDailyProblem(problems, today);
  const done = checked.has(today);

  const recentDays = Array.from({ length: 7 }, (_, i) => {
    const key = dateKeyBefore(today, i);
    return { key, problem: pickDailyProblem(problems, key), done: checked.has(key) };
  });

  return (
    <div>
      <div className={styles.pageHeader}>
        <h2 className={styles.pageTitle}>今日挑战</h2>
        <p className={styles.pageDate}>{formatTodayCn()}</p>
      </div>

      <ProblemCard problem={daily} defaultOpen />

      <div className={styles.checkinBar}>
        {done ? (
          <>
            <Tag icon={<CheckCircleFilled />} color="success" className={styles.doneTag}>
              今日已完成
            </Tag>
            <Button
              type="text"
              size="small"
              icon={<RollbackOutlined />}
              onClick={() => toggle(today)}
            >
              撤销打卡
            </Button>
          </>
        ) : (
          <Button type="primary" icon={<ThunderboltFilled />} onClick={() => toggle(today)}>
            完成今日挑战，打卡
          </Button>
        )}
      </div>

      <div className={styles.recentPanel}>
        <h3 className={styles.recentTitle}>最近 7 天</h3>
        <div className={styles.recentList}>
          {recentDays.map(({ key, problem, done: dayDone }) => (
            <div key={key} className={styles.recentRow}>
              <span className={styles.recentDate}>{key}</span>
              <span
                className={styles.recentTitleLink}
                onClick={() => navigate(`/problems?open=${problem.id}`)}
              >
                {problem.title}
              </span>
              <Tag color={DIFFICULTY_COLORS[problem.difficulty]}>
                {DIFFICULTY_LABELS[problem.difficulty]}
              </Tag>
              <span className={styles.recentStatus}>
                {dayDone ? (
                  <CheckCircleFilled className={styles.recentDone} />
                ) : (
                  <span className={styles.recentUndone}>未完成</span>
                )}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
