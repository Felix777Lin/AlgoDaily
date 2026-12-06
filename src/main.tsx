import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import '@ant-design/v5-patch-for-react-19';
import App from './App';
import './styles/global.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          // 配色用 antd 默认方案（主蓝 #1677ff），不自造色；
          // 自写样式的颜色见 styles/global.css 的语义变量（值同 antd token）
          borderRadius: 8,
        },
      }}
      // @ant-design/v5-patch-for-react-19（main.tsx 顶部 import）修复 React 19 下
      // antd 弹层与静态方法的兼容问题；弹层保持默认挂载到 body
    >
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <App />
      </BrowserRouter>
    </ConfigProvider>
  </StrictMode>,
);
