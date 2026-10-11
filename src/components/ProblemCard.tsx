import { Collapse, Tag } from 'antd';
import { BookOutlined, BulbOutlined, FileTextOutlined } from '@ant-design/icons';
import type { Problem } from '../data/types';
import { CATEGORY_LABELS, DIFFICULTY_COLORS, DIFFICULTY_LABELS } from '../data/types';
import ProblemMarkdown from './ProblemMarkdown';
import styles from './ProblemCard.module.css';

interface Props {
  problem: Problem;
  /** 是否默认展开题面（题库页列表默认折叠，今日题默认展开） */
  defaultOpen?: boolean;
}

export default function ProblemCard({ problem, defaultOpen = false }: Props) {
  const items = [
    {
      key: 'statement',
      label: (
        <span className={styles.panelLabel}>
          <FileTextOutlined /> 题面
        </span>
      ),
      children: <ProblemMarkdown text={problem.statement} />,
    },
    ...(problem.hints.length > 0
      ? [
          {
            key: 'hints',
            label: (
              <span className={styles.panelLabel}>
                <BulbOutlined /> 提示（{problem.hints.length}）
              </span>
            ),
            children: (
              <div>
                {problem.hints.map((hint, i) => (
                  <div key={i} className={styles.hintRow}>
                    <Tag color="gold" className={styles.hintTag}>
                      提示 {i + 1}
                    </Tag>
                    <span className={styles.hintText}>{hint}</span>
                  </div>
                ))}
              </div>
            ),
          },
        ]
      : []),
    {
      key: 'solution',
      label: (
        <span className={styles.panelLabel}>
          <BookOutlined /> 题解
        </span>
      ),
      children: <ProblemMarkdown text={problem.solution} />,
    },
  ];

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <h3 className={styles.title}>{problem.title}</h3>
        <div className={styles.meta}>
          <Tag color={DIFFICULTY_COLORS[problem.difficulty]}>
            {DIFFICULTY_LABELS[problem.difficulty]}
          </Tag>
          <Tag color="geekblue">{CATEGORY_LABELS[problem.category]}</Tag>
          <Tag className={styles.algoTag}>{problem.algo}</Tag>
          {problem.tags.map((t) => (
            <Tag key={t} color="default">
              {t}
            </Tag>
          ))}
        </div>
      </div>
      <Collapse
        items={items}
        defaultActiveKey={defaultOpen ? ['statement'] : []}
        className={styles.collapse}
      />
    </div>
  );
}
