import { useEffect, useRef, useState } from 'react';

/**
 * 元素进入视口附近后返回 true，并保持为 true（一次性）。
 * 用于把 Markdown 这类重内容推迟到滚动到附近再渲染。
 */
export function useInView<T extends HTMLElement>(rootMargin = '600px 0px') {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (inView) return;
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setInView(true);
        observer.disconnect();
      },
      { rootMargin },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [inView, rootMargin]);

  return { ref, inView };
}
