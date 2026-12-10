import { useEffect, useMemo } from 'react';
import { Button, Tag } from 'antd';
import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  ExportOutlined,
  RightOutlined,
} from '@ant-design/icons';
import { Link, useParams } from 'react-router-dom';
import NoteContent from '../components/NoteContent';
import DifficultyTag from '../components/common/DifficultyTag';
import EmptyState from '../components/common/EmptyState';
import PageHeader from '../components/common/PageHeader';
import Panel from '../components/common/Panel';
import { problemPath } from '../config/navigation';
import type { SolveRecord } from '../data/types';
import { CATEGORY_LABELS } from '../data/types';
import { RECORDS } from '../data/records';
import styles from './ProblemDetailPage.module.css';

/** 单题详情：可分享的固定地址、完整题解、相邻题目与同标签相关题目 */
export default function ProblemDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const records = RECORDS;
  const index = records.findIndex((item) => item.id === id);
  const record = index >= 0 ? records[index] : undefined;
  const newer = index > 0 ? records[index - 1] : undefined;
  const older = index >= 0 && index < records.length - 1 ? records[index + 1] : undefined;

  const related = useMemo(() => {
    if (!record || record.tags.length === 0) return [];
    const tags = new Set(record.tags);
    return records
      .filter((item) => item.id !== record.id)
      .map((item) => ({
        item,
        score: item.tags.filter((tag) => tags.has(tag)).length,
      }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score || (a.item.date < b.item.date ? 1 : -1))
      .slice(0, 4)
      .map(({ item }) => item);
  }, [record, records]);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = record ? `${record.title} · 题解 · AlgoDaily` : '题目不存在 · AlgoDaily';
  }, [record]);

  if (!record) {
    return (
      <div>
        <EmptyState
          title="题目不存在或已被移除"
          description="可以回到归档页，按日期或标签重新查找。"
          action={
            <Link to="/archive">
              <Button type="primary">返回归档</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div>
      <div className={styles.stickyBar}>
        <Link className={styles.stickyBack} to="/archive">
          <ArrowLeftOutlined /> 返回归档
        </Link>
        <span className={styles.stickyTitle}>{record.title}</span>
        <span className={styles.stickyMeta}>
          <DifficultyTag record={record} size="sm" />
          <span>{record.date}</span>
        </span>
      </div>

      <PageHeader
        title={record.title}
        sub={`${record.date}${record.source ? ` · ${record.source}` : ''}`}
        actions={
          record.url ? (
            <Button
              href={record.url}
              target="_blank"
              rel="noreferrer"
              icon={<ExportOutlined />}
            >
              查看原题
            </Button>
          ) : undefined
        }
      />

      <div className={styles.meta}>
        {typeof record.solved === 'boolean' && (
          <Tag color={record.solved ? 'green' : 'orange'}>
            {record.solved ? '独立解出' : '看了题解'}
          </Tag>
        )}
        <DifficultyTag record={record} />
        {record.category !== 'other' && (
          <Link to={`/archive?cat=${record.category}`}>
            <Tag color="geekblue">{CATEGORY_LABELS[record.category]}</Tag>
          </Link>
        )}
        {record.tags.map((tag) => (
          <Link key={tag} to={`/archive?tag=${encodeURIComponent(tag)}`}>
            <Tag>{tag}</Tag>
          </Link>
        ))}
      </div>

      <Panel title="题解" className={styles.notePanel}>
        <NoteContent key={record.id} record={record} />
      </Panel>

      <nav className={styles.pager} aria-label="相邻题目">
        {newer ? (
          <Link className={styles.pagerLink} to={problemPath(newer.id)}>
            <span className={styles.pagerLabel}>
              <ArrowLeftOutlined /> 较新
            </span>
            <span className={styles.pagerTitle}>{newer.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {older ? (
          <Link className={`${styles.pagerLink} ${styles.pagerNext}`} to={problemPath(older.id)}>
            <span className={styles.pagerLabel}>
              较旧 <ArrowRightOutlined />
            </span>
            <span className={styles.pagerTitle}>{older.title}</span>
          </Link>
        ) : (
          <span />
        )}
      </nav>

      {related.length > 0 && (
        <section className={styles.related}>
          <h2 className={styles.sectionTitle}>相关题目</h2>
          <div className={styles.relatedList}>
            {related.map((item) => (
              <RelatedProblem key={item.id} record={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function RelatedProblem({ record }: { record: SolveRecord }) {
  return (
    <Link className={styles.relatedItem} to={problemPath(record.id)}>
      <span className={styles.relatedMain}>
        <span className={styles.relatedTitle}>{record.title}</span>
        <span className={styles.relatedDate}>{record.date}</span>
      </span>
      <span className={styles.relatedSide}>
        <DifficultyTag record={record} />
        <RightOutlined className={styles.relatedArrow} />
      </span>
    </Link>
  );
}
