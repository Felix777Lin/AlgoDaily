import type { ReactNode } from 'react';
import styles from './PageHeader.module.css';

interface Props {
  /** 页面主标题 */
  title: string;
  /** 标题下的小字说明：日期、统计数、实时时钟等 */
  sub?: ReactNode;
  /** 右侧动作区：按钮、切换器等 */
  actions?: ReactNode;
}

/**
 * 页面页头：左侧标题 + 小字说明，右侧动作区。
 * 所有页面的第一屏统一入口，视觉与间距全站一致。
 */
export default function PageHeader({ title, sub, actions }: Props) {
  return (
    <div className={styles.header}>
      <div>
        <h2 className={styles.title}>{title}</h2>
        {sub && <p className={styles.sub}>{sub}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  );
}
