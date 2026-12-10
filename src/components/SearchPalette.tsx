import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Empty, Input, Modal } from 'antd';
import type { InputRef } from 'antd';
import { CloseOutlined, SearchOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import DifficultyTag from './common/DifficultyTag';
import { RECORDS } from '../data/records';
import { PROBLEM_LISTS } from '../data/generated/problem-lists';
import { getAllTagNames } from '../data/tags';
import { listPath, problemPath } from '../config/navigation';
import type { SolveRecord } from '../data/types';
import { fullDate } from '../utils/daily';
import styles from './SearchPalette.module.css';

interface Props {
  open: boolean;
  onClose: () => void;
}

/** 搜索结果：题目、标签、题单三类，按顺序分组展示 */
type SearchItem =
  | { kind: 'problem'; key: string; record: SolveRecord }
  | { kind: 'tag'; key: string; tag: string }
  | { kind: 'list'; key: string; id: string; title: string };

const GROUP_LABELS = { problem: '题目', tag: '标签', list: '题单' } as const;
const MAX_PROBLEMS = 6;
const MAX_TAGS = 6;
const MAX_LISTS = 4;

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

  const items = useMemo<SearchItem[]>(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return [];
    const problems: SearchItem[] = RECORDS.map((record) => ({
      record,
      score: scoreRecord(record, q),
    }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || (a.record.date < b.record.date ? 1 : -1))
      .slice(0, MAX_PROBLEMS)
      .map(({ record }) => ({ kind: 'problem', key: `p-${record.id}`, record }));
    const tags: SearchItem[] = getAllTagNames()
      .filter((tag) => tag.toLowerCase().includes(q))
      .slice(0, MAX_TAGS)
      .map((tag) => ({ kind: 'tag', key: `t-${tag}`, tag }));
    const lists: SearchItem[] = PROBLEM_LISTS.filter((list) =>
      list.title.toLowerCase().includes(q),
    )
      .slice(0, MAX_LISTS)
      .map((list) => ({ kind: 'list', key: `l-${list.id}`, id: list.id, title: list.title }));
    return [...problems, ...tags, ...lists];
  }, [keyword]);

  // 结果变化后高亮项回到第一条
  useEffect(() => setActive(0), [items]);

  const openItem = (item: SearchItem) => {
    onClose();
    if (item.kind === 'problem') navigate(problemPath(item.record.id));
    else if (item.kind === 'tag') navigate(`/archive?tag=${encodeURIComponent(item.tag)}`);
    else navigate(listPath(item.id));
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && items[active]) {
      e.preventDefault();
      openItem(items[active]);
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
          placeholder="搜索题名 / 题号 / 来源 / 标签 / 题单"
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
        ) : items.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="没有匹配的题目、标签或题单"
          />
        ) : (
          items.map((item, index) => (
            <Fragment key={item.key}>
              {(index === 0 || items[index - 1].kind !== item.kind) && (
                <div className={styles.groupTitle}>{GROUP_LABELS[item.kind]}</div>
              )}
              <button
                type="button"
                className={index === active ? `${styles.item} ${styles.active}` : styles.item}
                onMouseEnter={() => setActive(index)}
                onClick={() => openItem(item)}
              >
                {item.kind === 'problem' ? (
                  <>
                    <span className={styles.itemTitle}>
                      <Highlight text={item.record.title} keyword={keyword} />
                    </span>
                    <span className={styles.itemMeta}>
                      <Highlight
                        text={`${fullDate(item.record.date)} · ${item.record.source}`}
                        keyword={keyword}
                      />
                    </span>
                    <DifficultyTag record={item.record} size="sm" />
                  </>
                ) : item.kind === 'tag' ? (
                  <>
                    <span className={styles.itemTitle}>
                      # <Highlight text={item.tag} keyword={keyword} />
                    </span>
                    <span className={styles.itemMeta}>按标签筛选</span>
                  </>
                ) : (
                  <>
                    <span className={styles.itemTitle}>
                      <Highlight text={item.title} keyword={keyword} />
                    </span>
                    <span className={styles.itemMeta}>题单</span>
                  </>
                )}
              </button>
            </Fragment>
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
