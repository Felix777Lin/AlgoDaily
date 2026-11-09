import { Button, Collapse, Popconfirm, Tag } from 'antd';
import {
  BookOutlined,
  DeleteOutlined,
  EditOutlined,
  ExportOutlined,
} from '@ant-design/icons';
import type { SolveRecord } from '../data/types';
import { CATEGORY_LABELS, DIFFICULTY_COLORS, DIFFICULTY_LABELS } from '../data/types';
import Markdown from './Markdown';
import styles from './RecordCard.module.css';

interface Props {
  record: SolveRecord;
  /** 笔记是否默认展开（今日页展开，归档页收起） */
  defaultNoteOpen?: boolean;
  onEdit?: (record: SolveRecord) => void;
  onDelete?: (id: string) => void;
  /** 传入后分类标签可点击（归档页用于筛选） */
  onCategoryClick?: (cat: SolveRecord['category']) => void;
  /** 传入后标签可点击（归档页用于筛选，今日页跳归档带标签） */
  onTagClick?: (tag: string) => void;
}

export default function RecordCard({
  record,
  defaultNoteOpen = false,
  onEdit,
  onDelete,
  onCategoryClick,
  onTagClick,
}: Props) {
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
          <Tag color={record.solved ? 'green' : 'orange'}>
            {record.solved ? '独立解出' : '看了题解'}
          </Tag>
          <Tag
            style={{
              color: DIFFICULTY_COLORS[record.difficulty],
              borderColor: `${DIFFICULTY_COLORS[record.difficulty]}59`,
              backgroundColor: `${DIFFICULTY_COLORS[record.difficulty]}14`,
              fontWeight: 600,
            }}
          >
            {DIFFICULTY_LABELS[record.difficulty]}
          </Tag>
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

      {record.note && (
        <Collapse
          items={[
            {
              key: 'note',
              label: (
                <span className={styles.panelLabel}>
                  <BookOutlined /> 我的笔记
                </span>
              ),
              children: <Markdown content={record.note} />,
            },
          ]}
          defaultActiveKey={defaultNoteOpen ? ['note'] : []}
          className={styles.collapse}
        />
      )}

      {(onEdit || onDelete) && (
        <div className={styles.actions}>
          {record.url && (
            <Button type="text" size="small" icon={<ExportOutlined />} href={record.url} target="_blank">
              原题
            </Button>
          )}
          {onEdit && (
            <Button type="text" size="small" icon={<EditOutlined />} onClick={() => onEdit(record)}>
              编辑
            </Button>
          )}
          {onDelete && (
            <Popconfirm title="确定删除这条记录？" okText="删除" cancelText="取消" onConfirm={() => onDelete(record.id)}>
              <Button type="text" size="small" danger icon={<DeleteOutlined />}>
                删除
              </Button>
            </Popconfirm>
          )}
        </div>
      )}
    </div>
  );
}
