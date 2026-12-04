/**
 * 统一 Markdown 渲染：KaTeX 公式 + 代码高亮。
 * variant='note'   — 解题笔记（紧凑排版）
 * variant='problem'— 题面（Codeforces 风格：标题降阶、翻译引用块）
 */
import ReactMarkdown, { type Options } from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import cpp from 'highlight.js/lib/languages/cpp';
import python from 'highlight.js/lib/languages/python';
import java from 'highlight.js/lib/languages/java';
import javascript from 'highlight.js/lib/languages/javascript';
import bash from 'highlight.js/lib/languages/bash';
import 'katex/dist/katex.min.css';
// 浅色站点统一使用 GitHub 官方浅色代码高亮主题（主流、对比度足够）
import 'highlight.js/styles/github.css';
import styles from './Markdown.module.css';

interface Props {
  content: string;
  variant?: 'note' | 'problem';
}

// 只注册题面/笔记中常见的 5 种语言，替换 lowlight 默认的 35+ 种 common 语言集
const LANGUAGES = { cpp, python, java, javascript, bash };

const REMARK_PLUGINS: NonNullable<Options['remarkPlugins']> = [remarkMath];
const REHYPE_PLUGINS: NonNullable<Options['rehypePlugins']> = [
  rehypeKatex,
  [rehypeHighlight, { detect: true, ignoreMissing: true, languages: LANGUAGES }],
];

export default function Markdown({ content, variant = 'note' }: Props) {
  if (variant === 'problem') {
    return (
      <div className={styles.problem}>
        <ReactMarkdown
          remarkPlugins={REMARK_PLUGINS}
          rehypePlugins={REHYPE_PLUGINS}
          components={{
            h1: ({ children }) => <h2 className={styles.sectionTitle}>{children}</h2>,
            h2: ({ children }) => <h3 className={styles.sectionTitle}>{children}</h3>,
            h3: ({ children }) => <h4 className={styles.subSectionTitle}>{children}</h4>,
            blockquote: ({ children }) => (
              <blockquote className={styles.translation}>{children}</blockquote>
            ),
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
    );
  }

  return (
    <div className={styles.note}>
      <ReactMarkdown remarkPlugins={REMARK_PLUGINS} rehypePlugins={REHYPE_PLUGINS}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
