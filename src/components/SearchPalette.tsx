import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Empty, Input, Modal } from 'antd';
import type { InputRef } from 'antd';
import { CloseOutlined, SearchOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import DifficultyTag from './common/DifficultyTag';
import { RECORDS } from '../data/records';
import { problemPath } from '../config/navigation';
import type { SolveRecord } from '../data/types';
import { fullDate } from '../utils/daily';
import styles from './SearchPalette.module.css';

interface Props {
  open: boolean;
  onClose: () => void;
}

const MAX_RESULTS = 8;

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 把命中的关键词包成 mark，大小写不敏感 */
function Highlight({ text, keyword }: { text: string; keyword: string }) {
  const query = keyword.trim();
  if (!query) return <>{text}</>;
  const parts = text.split(new RegExp(`(${escapeRegExp(query)})`, 'gi'));
  const lower = query.toLowerCase();
  return (
    <>
      {parts.map((part, index) =>
        part.toLowerCase() === lower ? (
          <mark key={index} className={styles.mark}>
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

/** 简单加权：标题 > 标签 > 题号 > 来源，数据量小，不引入搜索库 */
function scoreRecord(record: SolveRecord, q: string): number {
  const title = record.title.toLowerCase();
  if (title.startsWith(q)) return 100;
  if (title.includes(q)) return 80;
  for (const tag of record.tags) {
    const t = tag.toLowerCase();
    if (t === q) return 75;
    if (t.includes(q)) return 50;
  }
  if (record.id.toLowerCase().includes(q)) return 45;
  if (record.source.toLowerCase().includes(q)) return 40;
  return 0;
}

/**
 * 全站搜索面板：导航放大镜或 Ctrl/⌘ + K 打开，
 * 搜题名 / 题号 / 来源 / 标签，↑↓ 选择、Enter 进入详情。
 */
export default function SearchPalette({ open, onClose }: Props) {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<InputRef>(null);

  // 每次打开重置关键词与选中项，并聚焦输入框
  useEffect(() => {
    if (!open) return;
    setKeyword('');
    setActive(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 80);
    return () => window.clearTimeout(timer);
  }, [open]);

  const results = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return [];
    return RECORDS.map((record) => ({ record, score: scoreRecord(record, q) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || (a.record.date < b.record.date ? 1 : -1))
      .slice(0, MAX_RESULTS)
      .map((item) => item.record);
  }, [keyword]);

  // 结果变化后高亮项回到第一条
  useEffect(() => setActive(0), [results]);

  const openRecord = (record: SolveRecord) => {
    onClose();
    navigate(problemPath(record.id));
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault();
      openRecord(results[active]);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      centered
      width="min(560px, calc(100vw - 32px))"
      styles={{ body: { padding: 12 } }}
    >
      <div className={styles.searchRow}>
        <Input
          ref={inputRef}
          size="large"
          allowClear
          prefix={<SearchOutlined />}
          placeholder="搜索题名 / 题号 / 来源 / 标签"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onKeyDown={onKeyDown}
        />
        <button
          type="button"
          className={styles.closeButton}
          onClick={onClose}
          title="关闭"
          aria-label="关闭搜索"
        >
          <CloseOutlined />
        </button>
      </div>
      <div className={styles.results}>
        {keyword.trim() === '' ? (
          <div className={styles.hint}>输入关键词开始搜索</div>
        ) : results.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="没有匹配的题目" />
        ) : (
          results.map((record, index) => (
            <button
              key={record.id}
              type="button"
              className={index === active ? `${styles.item} ${styles.active}` : styles.item}
              onMouseEnter={() => setActive(index)}
              onClick={() => openRecord(record)}
            >
              <span className={styles.itemTitle}>
                <Highlight text={record.title} keyword={keyword} />
              </span>
              <span className={styles.itemMeta}>
                <Highlight
                  text={`${fullDate(record.date)} · ${record.source}`}
                  keyword={keyword}
                />
              </span>
              <DifficultyTag record={record} size="sm" />
            </button>
          ))
        )}
      </div>
      <div className={styles.footer}>
        <span>↑↓ 选择 · Enter 打开</span>
        <span>Esc 关闭</span>
      </div>
    </Modal>
  );
}
