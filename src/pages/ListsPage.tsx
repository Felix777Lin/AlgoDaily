import { Empty } from 'antd';
import LazyMarkdown from '../components/LazyMarkdown';
import PageHeader from '../components/common/PageHeader';
import Panel from '../components/common/Panel';
import { PROBLEM_LISTS } from '../data/generated/problem-lists';
import styles from './ListsPage.module.css';

/** 题单：按专题整理，正文来自数据源仓库 题单/ 目录的 Markdown */
export default function ListsPage() {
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
        <Empty
          className={styles.empty}
          description="还没有题单，向数据仓库推送 题单 目录后这里会自动出现"
        />
      ) : (
        PROBLEM_LISTS.map((list) => (
          <Panel key={list.id} title={list.title} className={styles.panel}>
            <LazyMarkdown content={list.content} />
          </Panel>
        ))
      )}
    </div>
  );
}
