import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { PROBLEM_LISTS } from './src/data/generated/problem-lists';
import { RECORDS } from './src/data/records';
import { SITE_URL } from './src/config/site';

function escapeXml(value: string): string {
  return value.replace(
    /[<>&'"]/g,
    (char) =>
      ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[char] ?? char,
  );
}

/**
 * 构建期生成 sitemap.xml 与 robots.txt：
 * 页面是 SPA，详情页 /problem/:id、/lists/:id 无法被爬虫从静态 HTML 发现，
 * 因此直接根据构建时的数据生成完整地址列表。
 */
function seoFiles(): Plugin {
  return {
    name: 'seo-files',
    apply: 'build',
    generateBundle() {
      const paths = [
        '/',
        '/archive',
        '/lists',
        '/stats',
        ...PROBLEM_LISTS.map((list) => `/lists/${encodeURIComponent(list.id)}`),
        ...RECORDS.map((record) => `/problem/${encodeURIComponent(record.id)}`),
      ];
      const urls = paths
        .map(
          (path, index) =>
            `  <url><loc>${escapeXml(`${SITE_URL}${path}`)}</loc>${
              index === 0 ? '<changefreq>daily</changefreq><priority>1.0</priority>' : ''
            }</url>`,
        )
        .join('\n');
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      });
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), seoFiles()],
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        // 只固定 React 核心的 chunk；antd 交给 Rollup 按页面使用情况拆分，
        // 避免把只在归档/统计页用到的组件塞进首屏
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
        },
      },
    },
  },
});
