import { useParams } from 'react-router-dom';
import { Alert, Button, Empty } from 'antd';
import { ClockCircleOutlined, DatabaseOutlined, GlobalOutlined, BulbOutlined } from '@ant-design/icons';
import Markdown from '../components/Markdown';
import { getProblemById } from '../data/problems';
import { DIFFICULTY_COLORS, DIFFICULTY_LABELS, type Difficulty } from '../data/types';
import styles from './ProblemPage.module.css';

export default function ProblemPage() {
  const { problemId } = useParams<{ problemId: string }>();
  const problem = getProblemById(problemId);

  if (!problem) {
    return <Empty description="未找到该题面" className={styles.empty} />;
  }

  const diffKey = problem.difficulty as Difficulty | undefined;
  const diffColor = diffKey ? DIFFICULTY_COLORS[diffKey] : undefined;
  const diffLabel = diffKey ? DIFFICULTY_LABELS[diffKey] : undefined;

  return (
    <article>
      <div className={styles.metaRow}>
        {problem.number && <span className={styles.pill}>{problem.number}</span>}
        {diffKey && diffLabel && diffColor && (
          <span
            className={styles.pill}
            style={{ color: diffColor, backgroundColor: `${diffColor}14`, borderColor: `${diffColor}59`, fontWeight: 600 }}
          >
            {diffLabel}
          </span>
        )}
        {problem.isGym && <span className={styles.pill}>Gym</span>}
        {problem.source && <span className={styles.pill}>{problem.source}</span>}
        {problem.timeLimit && (
          <span className={styles.pill}>
            <ClockCircleOutlined className={styles.pillIcon} />
            {problem.timeLimit}
          </span>
        )}
        {problem.memoryLimit && (
          <span className={styles.pill}>
            <DatabaseOutlined className={styles.pillIcon} />
            {problem.memoryLimit}
          </span>
        )}
        {problem.url && (
          <a
            href={problem.url}
            target="_blank"
            rel="noreferrer"
            className={styles.pillLink}
          >
            <GlobalOutlined className={styles.pillIcon} />
            原题
          </a>
        )}
        {problem.hint && (
          <span className={styles.pillHint} title={problem.hint}>
            <BulbOutlined className={styles.pillIcon} />
            {problem.hint}
          </span>
        )}
      </div>
      <h2 className={styles.title}>
        {problem.index && <span className={styles.index}>{problem.index}.</span>}
        {problem.title}
      </h2>
      {problem.body ? (
        <Markdown content={problem.body} variant="problem" />
      ) : (
        // 导入的题面可能只有 frontmatter：不要让用户面对一片空白，给出明确说明与原题入口
        <Alert
          type="info"
          showIcon
          message="该题题面正文尚未收录"
          description={
            problem.url
              ? '目前只导入了题目的基础信息，完整题面请前往原题页面查看。'
              : '目前只导入了题目的基础信息，题面正文稍后补充。'
          }
          action={
            problem.url ? (
              <Button
                type="primary"
                size="small"
                href={problem.url}
                target="_blank"
                rel="noreferrer"
                icon={<GlobalOutlined />}
              >
                前往原题
              </Button>
            ) : undefined
          }
          className={styles.missingBody}
        />
      )}
    </article>
  );
}
