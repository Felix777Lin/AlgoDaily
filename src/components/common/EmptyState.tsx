import type { ReactNode } from 'react';
import { Empty } from 'antd';
import styles from './EmptyState.module.css';

interface Props {
  /** 主说明：为空的原因 */
  title: string;
  /** 补充说明：告诉用户下一步可以做什么 */
  description?: string;
  /** 操作区：通常是重置筛选/返回按钮 */
  action?: ReactNode;
}

/** 统一空状态：白底卡片 + 说明 + 可选操作，全站复用 */
export default function EmptyState({ title, description, action }: Props) {
  return (
    <div className={styles.wrap}>
      <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={title}>
        {description && <p className={styles.description}>{description}</p>}
        {action}
      </Empty>
    </div>
  );
}
