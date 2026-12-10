/** 统一 Markdown 渲染：解题笔记 + KaTeX 公式 + 代码高亮 + 复制代码 */
import { isValidElement, memo, useEffect, useRef, useState, type ReactNode } from 'react';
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

// 只注册笔记中常见的 5 种语言，替换 lowlight 默认的 35+ 种 common 语言集
const LANGUAGES = { cpp, python, java, javascript, bash };

/** 代码块左上角的语言标签文案 */
const LANG_LABELS: Record<string, string> = {
  cpp: 'C++',
  python: 'Python',
  java: 'Java',
  javascript: 'JS',
  bash: 'Bash',
};

/** 从 rehype-highlight 输出的 <code class="hljs language-xxx"> 中取语言名 */
function codeLabel(children: ReactNode): string | undefined {
  if (!isValidElement(children)) return undefined;
  const className = (children.props as { className?: string }).className ?? '';
  const lang = className.match(/language-(\w+)/)?.[1];
  return lang ? (LANG_LABELS[lang] ?? lang) : undefined;
}

const REMARK_PLUGINS: NonNullable<Options['remarkPlugins']> = [remarkMath];
const REHYPE_PLUGINS: NonNullable<Options['rehypePlugins']> = [
  rehypeKatex,
  [rehypeHighlight, { detect: true, ignoreMissing: true, languages: LANGUAGES }],
];

/** 代码块：保留原始 pre/code 结构，左上角语言标签、右上角复制按钮，溢出时右侧渐隐 */
function CodeBlock({ children }: { children?: ReactNode }) {
  const preRef = useRef<HTMLPreElement>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const [copied, setCopied] = useState(false);
  const [overflow, setOverflow] = useState(false);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  // 内容宽度超出代码框时，右侧显示渐隐提示可以横向滚动
  useEffect(() => {
    const pre = preRef.current;
    if (!pre) return;
    const check = () => setOverflow(pre.scrollWidth > pre.clientWidth + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(pre);
    return () => observer.disconnect();
  }, []);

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

  const lang = codeLabel(children);

  return (
    <div className={`${styles.codeBlock} ${overflow ? styles.overflow : ''}`}>
      {lang && <span className={styles.langLabel}>{lang}</span>}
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
  return (
    <div className={styles.note}>
      <ReactMarkdown
        remarkPlugins={REMARK_PLUGINS}
        rehypePlugins={REHYPE_PLUGINS}
        components={COMPONENTS}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

// 内容不变时不重新解析 Markdown，反复开合题解不会重复解析与高亮
export default memo(Markdown);
