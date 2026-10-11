import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import styles from './NoteMarkdown.module.css';

interface Props {
  text: string;
}

/** 渲染 Markdown + KaTeX 公式（$...$ / $$...$$），用于解题笔记 */
export default function NoteMarkdown({ text }: Props) {
  return (
    <div className={styles.md}>
      <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
        {text}
      </ReactMarkdown>
    </div>
  );
}
