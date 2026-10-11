import { Button, Collapse, Popconfirm, Tag } from 'antd';
import {
  BookOutlined,
  DeleteOutlined,
  EditOutlined,
  ExportOutlined,
} from '@ant-design/icons';
import type { SolveRecord } from '../data/types';
import { CATEGORY_LABELS, DIFFICULTY_COLORS, DIFFICULTY_LABELS } from '../data/types';
import NoteMarkdown from './NoteMarkdown';
import styles from './RecordCard.module.css';

interface Props {
  record: SolveRecord;
  /** 笔记是否默认展开（今日页展开，归档页收起） */
  defaultNoteOpen?: boolean;
  onEdit?: (record: SolveRecord) => void;
  onDelete?: (id: string) => void;
}

export default function RecordCard({
  record,
  defaultNoteOpen = false,
  onEdit,
  onDelete,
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
          <Tag color={DIFFICULTY_COLORS[record.difficulty]}>
            {DIFFICULTY_LABELS[record.difficulty]}
          </Tag>
          <Tag color="geekblue">{CATEGORY_LABELS[record.category]}</Tag>
          <Tag className={styles.sourceTag}>{record.source}</Tag>
          {record.tags.map((t) => (
            <Tag key={t} color="default">
              {t}
            </Tag>
          ))}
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
              children: <NoteMarkdown text={record.note} />,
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
