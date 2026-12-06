import { useEffect, useState } from 'react';
import { ClockCircleOutlined } from '@ant-design/icons';
import { formatBeijingNow } from '../utils/daily';

/** 实时北京时间（固定 UTC+8），每秒刷新；单独成组件避免整页重渲染 */
export default function BeijingClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      <ClockCircleOutlined style={{ opacity: 0.55 }} />
      {formatBeijingNow(now)}
    </span>
  );
}
