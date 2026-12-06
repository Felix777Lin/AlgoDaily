import { Tag } from 'antd';
import type { SolveRecord } from '../../data/types';
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_TONE_COLORS,
  difficultyTone,
} from '../../data/types';
import styles from './DifficultyTag.module.css';

interface Props {
  record: SolveRecord;
  /** 紧凑尺寸：归档表格/抽屉内使用较小字号与内边距 */
  size?: 'sm' | 'md';
}

/**
 * 难度标签：透明底 + 0.5px 同色描边 + 同色文字，全站统一。
 * 无难度时渲染 null；数值评分按分段取色，命名难度回退到三档语义色。
 */
export default function DifficultyTag({ record, size = 'md' }: Props) {
  if (!record.difficulty) return null;
  const color = DIFFICULTY_TONE_COLORS[difficultyTone(record)];
  const label = record.difficultyLabel ?? DIFFICULTY_LABELS[record.difficulty];
  return (
    <Tag
      className={size === 'sm' ? `${styles.tag} ${styles.sm}` : styles.tag}
      style={{ color, borderColor: color, borderWidth: '0.5px', background: 'transparent' }}
    >
      {label}
    </Tag>
  );
}
