import { useState } from 'react';
import { Collapse, Tag } from 'antd';
import { BookOutlined, CodeOutlined, ExportOutlined } from '@ant-design/icons';
import type { SolveRecord } from '../data/types';
import { CATEGORY_LABELS } from '../data/types';
import CodeViewer from './CodeViewer';
import Markdown from './Markdown';
import styles from './RecordCard.module.css';

interface Props {
  record: SolveRecord;
  /** 笔记是否默认展开（今日页展开，归档页收起） */
  defaultNoteOpen?: boolean;
  /** 传入后分类标签可点击（归档页用于筛选） */
  onCategoryClick?: (cat: SolveRecord['category']) => void;
  /** 传入后标签可点击（归档页用于筛选，今日页跳归档带标签） */
  onTagClick?: (tag: string) => void;
}

export default function RecordCard({
  record,
  defaultNoteOpen = false,
  onCategoryClick,
  onTagClick,
}: Props) {
  const [openKeys, setOpenKeys] = useState<string[]>(
    defaultNoteOpen && record.note ? ['note'] : [],
  );

  const panels = [
    ...(record.note
      ? [
          {
            key: 'note',
            label: (
              <span className={styles.panelLabel}>
                <BookOutlined /> 我的笔记
              </span>
            ),
            children: <Markdown content={record.note} />,
          },
        ]
      : []),
    ...(record.codeUrl
      ? [
          {
            key: 'code',
            label: (
              <span className={styles.panelLabel}>
                <CodeOutlined /> 解题代码
              </span>
            ),
            children: openKeys.includes('code') ? <CodeViewer url={record.codeUrl} /> : null,
          },
        ]
      : []),
  ];

  const title = record.url ? (
    <a href={record.url} target="_blank" rel="noreferrer" className={styles.titleLink}>
      {record.title}
      <ExportOutlined className={styles.titleIcon} />
    </a>
  ) : (
    <span className={styles.titleLink}>{record.title}</span>
  );

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <h3 className={styles.title}>{title}</h3>
        <div className={styles.meta}>
          {typeof record.solved === 'boolean' && (
            <Tag color={record.solved ? 'green' : 'orange'}>
              {record.solved ? '独立解出' : '看了题解'}
            </Tag>
          )}
          {onCategoryClick ? (
            <Tag
              color="geekblue"
              className={styles.tagClickable}
              onClick={() => onCategoryClick(record.category)}
            >
              {CATEGORY_LABELS[record.category]}
            </Tag>
          ) : (
            <Tag color="geekblue">{CATEGORY_LABELS[record.category]}</Tag>
          )}
          <Tag className={styles.sourceTag}>{record.source}</Tag>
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

      {panels.length > 0 && (
        <Collapse
          items={panels}
          activeKey={openKeys}
          onChange={(keys) => setOpenKeys(Array.isArray(keys) ? keys : [keys])}
          className={styles.collapse}
        />
      )}
    </div>
  );
}
