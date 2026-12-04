import { useEffect, useState } from 'react';
import { Alert, Spin } from 'antd';
import Markdown from './Markdown';

/** 按需加载代码文件（txt），并用统一 Markdown 代码块渲染高亮 */
export default function CodeViewer({ url }: { url: string }) {
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setCode(null);
    setError(null);
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((text) => {
        if (!cancelled) setCode(text);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : '加载失败');
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (error) return <Alert type="error" showIcon message="代码加载失败" description={error} />;
  if (code === null) return <Spin />;
  return <Markdown content={`\`\`\`cpp\n${code.replace(/\r\n/g, '\n')}\n\`\`\``} />;
}
