import { memo, useEffect, useState } from 'react';
import { Empty, Skeleton } from 'antd';
import LazyMarkdown from './LazyMarkdown';
import { getCachedNote, loadNote } from '../data/notes';
import type { SolveRecord } from '../data/types';

/** 题解内容：按月份分片异步加载，打开时再拉取对应月份正文 */
function NoteContent({ record }: { record: SolveRecord }) {
  // 已缓存的题解同步渲染，避免展开时先闪一帧骨架屏
  const cached = getCachedNote(record);
  const [note, setNote] = useState(cached ?? '');
  const [loading, setLoading] = useState(cached === undefined);

  useEffect(() => {
    const current = getCachedNote(record);
    if (current !== undefined) {
      setNote(current);
      setLoading(false);
      return;
    }

    let alive = true;
    setLoading(true);
    loadNote(record)
      .then((text) => {
        if (!alive) return;
        setNote(text);
        setLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setNote('');
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [record]);

  if (loading) return <Skeleton active paragraph={{ rows: 8 }} />;
  if (!note) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无题解" />;
  return <LazyMarkdown content={note} />;
}

export default memo(NoteContent);
