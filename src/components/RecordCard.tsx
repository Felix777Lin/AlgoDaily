import { memo } from 'react';
import { Tag } from 'antd';
import { BookOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import type { SolveRecord } from '../data/types';
import { CATEGORY_LABELS } from '../data/types';
import { problemPath } from '../config/navigation';
import DifficultyTag from './common/DifficultyTag';
import NoteContent from './NoteContent';
import { useInView } from '../hooks/useInView';
import styles from './RecordCard.module.css';

interface Props {
  record: SolveRecord;
  /** 平铺行样式：嵌在按天分组卡片内时使用，避免卡片套卡片 */
  flat?: boolean;
  /** 传入后分类标签可点击（归档页用于筛选） */
  onCategoryClick?: (cat: SolveRecord['category']) => void;
  /** 传入后标签可点击（归档页用于筛选，今日页跳归档带标签） */
  onTagClick?: (tag: string) => void;
}

/**
 * 单条刷题记录卡片。题解不再折叠，直接平铺展示；
 * 首页由按天分组控制整体内容量，归档页仍用抽屉查看题解。
 */
function RecordCard({ record, flat = false, onCategoryClick, onTagClick }: Props) {
  const hasNote = Boolean(record.hasNote);
  // 题解解析与高亮开销较大：滚动到附近后再渲染，减少首屏工作量
  const { ref: noteRef, inView: noteInView } = useInView<HTMLElement>();

  const title = (
    <Link to={problemPath(record.id)} className={styles.titleLink}>
      {record.title}
    </Link>
  );

  return (
    <div className={flat ? styles.cardFlat : styles.card}>
      <div className={styles.header}>
        <h3 className={styles.title}>{title}</h3>
        <div className={styles.meta}>
          {typeof record.solved === 'boolean' && (
            <Tag color={record.solved ? 'green' : 'orange'}>
              {record.solved ? '独立解出' : '看了题解'}
            </Tag>
          )}
          <DifficultyTag record={record} />
          {record.category !== 'other' &&
            (onCategoryClick ? (
              <Tag
                color="geekblue"
                className={styles.tagClickable}
                onClick={() => onCategoryClick(record.category)}
              >
                {CATEGORY_LABELS[record.category]}
              </Tag>
            ) : (
              <Tag color="geekblue">{CATEGORY_LABELS[record.category]}</Tag>
            ))}
          {record.tags.map((t) =>
            onTagClick ? (
              <Tag
                key={t}
                className={styles.tagClickable}
                onClick={() => onTagClick(t)}
              >
                {t}
              </Tag>
            ) : (
              <Tag key={t} color="default">
                {t}
              </Tag>
            ),
          )}
        </div>
        <div className={styles.dateRow}>{record.date}</div>
      </div>

      {hasNote && (
        <section ref={noteRef} className={styles.noteSection}>
          <h4 className={styles.noteHeading}>
            <BookOutlined /> 题解
          </h4>
          {noteInView ? (
            <NoteContent record={record} />
          ) : (
            <div className={styles.notePending}>滚动到此处时加载题解</div>
          )}
        </section>
      )}
    </div>
  );
}

export default memo(RecordCard);
