import { lazy, Suspense } from 'react';
import { Skeleton } from 'antd';

/** Markdown 渲染器体积较大（ReactMarkdown + KaTeX + 高亮），改为需要时再加载 */
const Markdown = lazy(() => import('./Markdown'));

export default function LazyMarkdown({ content }: { content: string }) {
  return (
    <Suspense fallback={<Skeleton active paragraph={{ rows: 6 }} />}>
      <Markdown content={content} />
    </Suspense>
  );
}
