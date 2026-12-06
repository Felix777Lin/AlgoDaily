import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';

export type ThemeMode = 'light' | 'dark';

/** localStorage 键名：index.html 引用的 theme-init.js 也会读取它，改动需同步 */
export const THEME_STORAGE_KEY = 'algodaily-theme';

interface ThemeContextValue {
  mode: ThemeMode;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/** 初始值只认用户明确保存过的选择，默认浅色 */
function readInitialMode(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // 隐私模式下 localStorage 不可用，回退浅色
  }
  return 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>(readInitialMode);

  // 把主题写到 <html data-theme>，CSS 变量与 color-scheme 随之切换
  useEffect(() => {
    document.documentElement.dataset.theme = mode;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // 写入失败不影响本次会话
    }
  }, [mode]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      toggle: () => {
        const next = mode === 'dark' ? 'light' : 'dark';
        const doc = document as Document & {
          startViewTransition?: (callback: () => void) => void;
        };
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        // 不支持 View Transitions 或用户偏好减少动画时，直接切换
        if (reduceMotion || !doc.startViewTransition) {
          setMode(next);
          return;
        }
        // 用快照过渡：新主题从左上角圆形展开（动画定义在 global.css）
        doc.startViewTransition(() => {
          flushSync(() => setMode(next));
        });
      },
    }),
    [mode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeMode(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useThemeMode 必须在 ThemeProvider 内使用');
  return ctx;
}
