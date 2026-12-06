import type { CSSProperties } from 'react';
import styles from './StatCards.module.css';

export interface StatItem {
  /** 主数值（数字或字符串） */
  value: string | number;
  /** 数值下方的说明标签 */
  label: string;
}

interface Props {
  items: StatItem[];
}

/**
 * 统计卡行：一排「大数字 + 标签」卡片，列数随 items 数量自动等分。
 * 用于统计页的数据概览。
 */
export default function StatCards({ items }: Props) {
  return (
    <div
      className={styles.row}
      style={{ '--stat-cols': items.length } as CSSProperties}
    >
      {items.map((item) => (
        <div key={item.label} className={styles.card}>
          <div className={styles.value}>{item.value}</div>
          <div className={styles.label}>{item.label}</div>
        </div>
      ))}
    </div>
  );
}
