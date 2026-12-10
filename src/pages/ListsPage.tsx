import { RightOutlined, UnorderedListOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import EmptyState from '../components/common/EmptyState';
import PageHeader from '../components/common/PageHeader';
import { PROBLEM_LISTS } from '../data/generated/problem-lists';
import { listPath } from '../config/navigation';
import styles from './ListsPage.module.css';

/** 题单列表：每个题单是一篇独立文档，点击进入 /lists/:id */
export default function ListsPage() {
  const navigate = useNavigate();

  return (
    <div>
      <PageHeader
        title="题单"
        sub={
          PROBLEM_LISTS.length > 0
            ? `按专题整理，共 ${PROBLEM_LISTS.length} 个题单`
            : '按专题整理的题目清单'
        }
      />

      {PROBLEM_LISTS.length === 0 ? (
        <EmptyState
          title="还没有题单"
          description="向数据仓库推送 题单 目录后，这里会按专题自动出现。"
        />
      ) : (
        <div className={styles.grid}>
          {PROBLEM_LISTS.map((list) => {
            // 粗略统计题数：文档里指向题目的 Markdown 链接数
            const count = (list.content.match(/\]\(https?:\/\//g) ?? []).length;
            return (
              <button
                key={list.id}
                type="button"
                className={styles.card}
                onClick={() => navigate(listPath(list.id))}
              >
                <span className={styles.cardIcon}>
                  <UnorderedListOutlined />
                </span>
                <span className={styles.cardBody}>
                  <span className={styles.cardTitle}>{list.title}</span>
                  <span className={styles.cardMeta}>
                    {count > 0 ? `${count} 道题` : '专题文档'}
                  </span>
                </span>
                <RightOutlined className={styles.cardArrow} />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
