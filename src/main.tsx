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
 * Cloudflare Web Analytics：无 Cookie 的访问统计。
 * 在 Cloudflare 控制台 → Web Analytics 创建站点后可拿到 token，
 * 配置为构建环境变量 VITE_CF_ANALYTICS_TOKEN 即生效；未配置时不加载。
 */
function initAnalytics() {
  const token = import.meta.env.VITE_CF_ANALYTICS_TOKEN;
  if (!token) return;
  const script = document.createElement('script');
  script.defer = true;
  script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  script.dataset.cfBeacon = JSON.stringify({ token });
  document.head.appendChild(script);
}

initAnalytics();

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
