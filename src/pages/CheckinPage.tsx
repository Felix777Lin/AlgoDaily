import { Button, Tag } from 'antd';
import { CheckCircleFilled, RollbackOutlined, ThunderboltFilled } from '@ant-design/icons';
import Heatmap from '../components/Heatmap';
import { useCheckins } from '../hooks/useCheckins';
import { todayKey } from '../utils/daily';
import styles from './CheckinPage.module.css';

export default function CheckinPage() {
  const { checked, toggle, stats } = useCheckins();
  const today = todayKey();
  const done = checked.has(today);

  return (
    <div>
      <div className={styles.pageHeader}>
        <h2 className={styles.pageTitle}>打卡</h2>
        <p className={styles.pageSub}>完成当日的每日挑战后回来打卡，记录保存在本地浏览器</p>
      </div>

      <div className={styles.statsRow}>
        <div className={styles.statCard}>
          <div className={styles.statValue}>{stats.total}</div>
          <div className={styles.statLabel}>累计打卡（天）</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statValue}>{stats.streak}</div>
          <div className={styles.statLabel}>当前连击（天）</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statValue}>{stats.bestStreak}</div>
          <div className={styles.statLabel}>最长连击（天）</div>
        </div>
      </div>

      <div className={styles.heatmapPanel}>
        <Heatmap checked={checked} />
      </div>

      <div className={styles.todayBar}>
        {done ? (
          <>
            <Tag icon={<CheckCircleFilled />} color="success" className={styles.doneTag}>
              今日已打卡
            </Tag>
            <Button
              type="text"
              size="small"
              icon={<RollbackOutlined />}
              onClick={() => toggle(today)}
            >
              撤销
            </Button>
          </>
        ) : (
          <Button type="primary" icon={<ThunderboltFilled />} onClick={() => toggle(today)}>
            今日打卡
          </Button>
        )}
      </div>
    </div>
  );
}
