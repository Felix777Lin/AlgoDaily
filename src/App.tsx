import { lazy, Suspense, useEffect } from 'react';
import { Layout, Skeleton } from 'antd';
import { Route, Routes, useLocation } from 'react-router-dom';
import AppHeader from './components/layout/AppHeader';
import AppFooter from './components/layout/AppFooter';
import ErrorBoundary from './components/common/ErrorBoundary';
import { NAV_ITEMS } from './config/navigation';
import styles from './App.module.css';

// 页面级代码分割：按路由懒加载，减小首屏包体
const TodayPage = lazy(() => import('./pages/TodayPage'));
const ArchivePage = lazy(() => import('./pages/ArchivePage'));
const ListsPage = lazy(() => import('./pages/ListsPage'));
const ListDetailPage = lazy(() => import('./pages/ListDetailPage'));
const StatsPage = lazy(() => import('./pages/StatsPage'));
const ProblemDetailPage = lazy(() => import('./pages/ProblemDetailPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

const { Content } = Layout;

/** 应用骨架：顶部导航 + 内容容器 + 路由出口 */
export default function App() {
  const { pathname } = useLocation();

  // 浏览器标签页标题随页面切换；详情页与 404 由页面自身设置
  useEffect(() => {
    if (pathname.startsWith('/problem/') || pathname.startsWith('/lists/')) return;
    const item = NAV_ITEMS.find((n) => n.key === pathname);
    if (item) document.title = `${item.title} · AlgoDaily`;
  }, [pathname]);

  return (
    <Layout className={styles.layout}>
      <AppHeader />
      <Content className={styles.content}>
        <div className={styles.container}>
          <ErrorBoundary key={pathname}>
            <Suspense
              fallback={
                <div className={styles.routeSkeleton}>
                  <Skeleton active title={{ width: 180 }} paragraph={{ rows: 6 }} />
                </div>
              }
            >
              <Routes>
                <Route path="/" element={<TodayPage />} />
                <Route path="/archive" element={<ArchivePage />} />
                <Route path="/lists" element={<ListsPage />} />
                <Route path="/lists/:id" element={<ListDetailPage />} />
                <Route path="/stats" element={<StatsPage />} />
                <Route path="/problem/:id" element={<ProblemDetailPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </div>
      </Content>
      <AppFooter />
    </Layout>
  );
}
