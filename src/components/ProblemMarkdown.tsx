import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import styles from './ProblemMarkdown.module.css';

interface Props {
  text: string;
}

/** 渲染 Markdown + KaTeX 公式（$...$ / $$...$$） */
export default function ProblemMarkdown({ text }: Props) {
  return (
    <div className={styles.md}>
      <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
        {text}
      </ReactMarkdown>
    </div>
  );
}
