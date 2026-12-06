import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider, theme as antdTheme } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import '@ant-design/v5-patch-for-react-19';
import { ThemeProvider, useThemeMode } from './hooks/theme';
import App from './App';
import './styles/global.css';

/**
 * 主题注入层：antd 组件跟随 darkAlgorithm 切换；
 * 自写样式的颜色全部来自 styles/global.css 的变量（html[data-theme] 覆写）。
 */
function ThemedApp() {
  const { mode } = useThemeMode();

  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        // 配色用 antd 默认方案（主蓝 #1677ff），不自造色
        algorithm: mode === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          borderRadius: 8,
        },
      }}
      // @ant-design/v5-patch-for-react-19（main.tsx 顶部 import）修复 React 19 下
      // antd 弹层与静态方法的兼容问题；弹层保持默认挂载到 body
    >
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ConfigProvider>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <ThemedApp />
    </ThemeProvider>
  </StrictMode>,
);
