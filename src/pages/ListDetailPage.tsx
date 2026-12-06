import { useEffect } from 'react';
import { Button, Empty } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import LazyMarkdown from '../components/LazyMarkdown';
import PageHeader from '../components/common/PageHeader';
import Panel from '../components/common/Panel';
import { PROBLEM_LISTS } from '../data/generated/problem-lists';
import styles from './ListDetailPage.module.css';

/** 单个题单文档：路由 /lists/:id，对应数据源仓库 题单/<专题>/<专题>.md */
export default function ListDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  // useParams 已自动 decode，直接按 id 匹配
  const list = PROBLEM_LISTS.find((l) => l.id === id);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [id]);

  // 标题由页面自身设置，App 对 /lists/ 路径不再覆盖
  useEffect(() => {
    if (list) document.title = `${list.title} · AlgoDaily`;
  }, [list]);

  if (!list) {
    return (
      <div>
        <PageHeader title="题单" />
        <Empty className={styles.empty} description="题单不存在或已被移除">
          <Button type="primary" onClick={() => navigate('/lists')}>
            返回题单列表
          </Button>
        </Empty>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={list.title}
        sub="题单 · 专题文档"
        actions={
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/lists')}>
            全部题单
          </Button>
        }
      />
      <Panel>
        <LazyMarkdown content={list.content} />
      </Panel>
    </div>
  );
}
