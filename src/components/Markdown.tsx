/** 统一 Markdown 渲染：解题笔记 + KaTeX 公式 + 代码高亮 + 目录 + 复制代码 */
import { memo, useEffect, useRef, useState, type ReactNode } from 'react';
import ReactMarkdown, { type Components, type Options } from 'react-markdown';
import { CheckOutlined, CopyOutlined } from '@ant-design/icons';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import cpp from 'highlight.js/lib/languages/cpp';
import python from 'highlight.js/lib/languages/python';
import java from 'highlight.js/lib/languages/java';
import javascript from 'highlight.js/lib/languages/javascript';
import bash from 'highlight.js/lib/languages/bash';
import 'katex/dist/katex.min.css';
// 代码高亮配色不引入 highlight.js 自带主题：
// 由 Markdown.module.css 引用全局变量实现，浅色为 GitHub Light、暗色为 GitHub Dark
import styles from './Markdown.module.css';

interface Props {
  content: string;
}

interface TocItem {
  id: string;
  level: number;
  text: string;
}

// 只注册笔记中常见的 5 种语言，替换 lowlight 默认的 35+ 种 common 语言集
const LANGUAGES = { cpp, python, java, javascript, bash };

const REMARK_PLUGINS: NonNullable<Options['remarkPlugins']> = [remarkMath];
const REHYPE_PLUGINS: NonNullable<Options['rehypePlugins']> = [
  rehypeKatex,
  [rehypeHighlight, { detect: true, ignoreMissing: true, languages: LANGUAGES }],
];

/** 代码块：保留原始 pre/code 结构，右上角浮出复制按钮 */
function CodeBlock({ children }: { children?: ReactNode }) {
  const preRef = useRef<HTMLPreElement>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const [copied, setCopied] = useState(false);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const onCopy = async () => {
    const text = preRef.current?.innerText ?? '';
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // 非安全上下文（如 http 内网）无法写剪贴板，静默忽略
    }
  };

  return (
    <div className={styles.codeBlock}>
      <button type="button" className={styles.copyButton} onClick={onCopy} aria-label="复制代码">
        {copied ? <CheckOutlined /> : <CopyOutlined />}
        <span>{copied ? '已复制' : '复制'}</span>
      </button>
      <pre ref={preRef}>{children}</pre>
    </div>
  );
}

const COMPONENTS: Components = {
  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
};

function Markdown({ content }: Props) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [toc, setToc] = useState<TocItem[]>([]);

  // 渲染完成后扫描 h2/h3 生成目录，并补齐锚点 id
  useEffect(() => {
    const root = contentRef.current;
    if (!root) return;
    const items = [...root.querySelectorAll<HTMLElement>('h2, h3')]
      .map((heading, index) => {
        if (!heading.id) heading.id = `note-heading-${index + 1}`;
        return {
          id: heading.id,
          level: Number(heading.tagName.slice(1)),
          text: heading.textContent?.trim() ?? '',
        };
      })
      .filter((item) => item.text);
    setToc(items);
  }, [content]);

  return (
    <div className={styles.note}>
      {toc.length >= 2 && (
        <details className={styles.toc}>
          <summary className={styles.tocSummary}>目录 · {toc.length} 节</summary>
          <ol className={styles.tocList}>
            {toc.map((item) => (
              <li key={item.id} className={item.level === 3 ? styles.tocSub : undefined}>
                <a href={`#${item.id}`}>{item.text}</a>
              </li>
            ))}
          </ol>
        </details>
      )}
      <div ref={contentRef}>
        <ReactMarkdown
          remarkPlugins={REMARK_PLUGINS}
          rehypePlugins={REHYPE_PLUGINS}
          components={COMPONENTS}
        >
          {content}
        </ReactMarkdown>
      </div>
    </div>
  );
}

// 内容不变时不重新解析 Markdown，反复开合题解不会重复解析与高亮
export default memo(Markdown);
