import type { ReactNode } from 'react';
import styles from './Panel.module.css';

interface Props {
  /** 面板标题（可省略：内容自带标题时避免重复） */
  title?: ReactNode;
  /** 锚点 id，便于页面内跳转 */
  id?: string;
  /** 面板间距等布局微调，通过页面样式类传入 */
  className?: string;
  children: ReactNode;
}

/**
 * 内容面板：白底圆角卡片 + 标题，全站统一的第二层内容容器。
 * 外边距由调用方通过 className 控制，组件本身不带 margin。
 */
export default function Panel({ title, id, className, children }: Props) {
  return (
    <section id={id} className={className ? `${styles.panel} ${className}` : styles.panel}>
      {title && <h3 className={styles.title}>{title}</h3>}
      {children}
    </section>
  );
}
