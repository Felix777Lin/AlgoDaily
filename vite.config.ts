import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        // 分包：大依赖独立成 chunk，页面 chunk 更小，浏览器可长期缓存
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'antd-vendor': ['antd', '@ant-design/icons', '@ant-design/v5-patch-for-react-19'],
          'markdown-vendor': [
            'react-markdown',
            'remark-math',
            'rehype-katex',
            'rehype-highlight',
            'katex',
            'highlight.js',
          ],
        },
      },
    },
  },
});
