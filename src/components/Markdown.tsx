/** 统一 Markdown 渲染：解题笔记 + KaTeX 公式 + 代码高亮 */
import { memo } from 'react';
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
// 代码高亮配色不引入 highlight.js 自带主题：
// 由 Markdown.module.css 引用全局变量实现，浅色为 GitHub Light、暗色为 GitHub Dark
import styles from './Markdown.module.css';

interface Props {
  content: string;
}

// 只注册笔记中常见的 5 种语言，替换 lowlight 默认的 35+ 种 common 语言集
const LANGUAGES = { cpp, python, java, javascript, bash };

const REMARK_PLUGINS: NonNullable<Options['remarkPlugins']> = [remarkMath];
const REHYPE_PLUGINS: NonNullable<Options['rehypePlugins']> = [
  rehypeKatex,
  [rehypeHighlight, { detect: true, ignoreMissing: true, languages: LANGUAGES }],
];

function Markdown({ content }: Props) {
  return (
    <div className={styles.note}>
      <ReactMarkdown remarkPlugins={REMARK_PLUGINS} rehypePlugins={REHYPE_PLUGINS}>
        {content}
      </ReactMarkdown>
    </div>
  );
}

// 内容不变时不重新解析 Markdown，反复开合题解不会重复解析与高亮
export default memo(Markdown);
