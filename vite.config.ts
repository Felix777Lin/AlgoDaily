import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages 项目站点部署在 /AlgoDaily/ 子路径；CI 中通过 GITHUB_PAGES 开启，本地保持根路径
  base: process.env.GITHUB_PAGES === '1' ? '/AlgoDaily/' : '/',
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        // 分包：大依赖独立成 chunk，页面 chunk 更小，浏览器可长期缓存
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'antd-vendor': ['antd', '@ant-design/icons', '@ant-design/v5-patch-for-react-19'],
        },
      },
    },
  },
});
