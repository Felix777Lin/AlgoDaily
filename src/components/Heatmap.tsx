import { useMemo } from 'react';
import { formatDate, todayKey } from '../utils/daily';
import styles from './Heatmap.module.css';

interface Props {
  /** 已打卡日期集合（YYYY-MM-DD） */
  checked: Set<string>;
  /** 展示的周数，默认最近 26 周（半年） */
  weeks?: number;
}

const WEEKDAY_LABELS = ['', '一', '', '三', '', '五', ''];

interface Cell {
  dateKey: string;
  dayOfMonth: number;
  month: number;
  future: boolean;
}

export default function Heatmap({ checked, weeks = 26 }: Props) {
  const { columns, monthLabels } = useMemo(() => {
    const today = todayKey();
    const now = new Date();
    // 今天所在周的周一（周一为一周之首）
    const dow = (now.getDay() + 6) % 7;
    const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow - (weeks - 1) * 7);

    const cols: Cell[][] = [];
    for (let w = 0; w < weeks; w++) {
      const col: Cell[] = [];
      for (let d = 0; d < 7; d++) {
        col.push({
          dateKey: formatDate(cursor),
          dayOfMonth: cursor.getDate(),
          month: cursor.getMonth() + 1,
          future: formatDate(cursor) > today,
        });
        cursor.setDate(cursor.getDate() + 1);
      }
      cols.push(col);
    }

    // 月份标签：每列内第一次出现「1 号」时标出该月；否则沿用列首月份变化
    const labels: string[] = [];
    let prevMonth = -1;
    for (const col of cols) {
      const anchor = col.find((c) => c.dayOfMonth === 1) ?? col[0];
      if (anchor.month !== prevMonth) {
        labels.push(`${anchor.month}月`);
        prevMonth = anchor.month;
      } else {
        labels.push('');
      }
    }
    return { columns: cols, monthLabels: labels };
  }, [checked, weeks]);

  return (
    <div>
      <div className={styles.wrap}>
        <div className={styles.weekdayCol}>
          <div className={styles.monthLabel} />
          {WEEKDAY_LABELS.map((label, i) => (
            <div key={i} className={styles.weekday}>
              {label}
            </div>
          ))}
        </div>
        <div className={styles.weeks}>
          {columns.map((col, w) => (
            <div key={w} className={styles.weekCol}>
              <div className={styles.monthLabel}>{monthLabels[w]}</div>
              {col.map((cell) => (
                <div
                  key={cell.dateKey}
                  className={[
                    styles.cell,
                    cell.future ? styles.future : checked.has(cell.dateKey) ? styles.done : '',
                  ].join(' ')}
                  title={`${cell.dateKey}${cell.future ? '' : checked.has(cell.dateKey) ? ' · 已完成' : ' · 未完成'}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className={styles.legend}>
        <span className={styles.legendText}>未完成</span>
        <span className={`${styles.cell} ${styles.legendCell}`} />
        <span className={`${styles.cell} ${styles.done} ${styles.legendCell}`} />
        <span className={styles.legendText}>已完成</span>
      </div>
    </div>
  );
}
