import { lazy, Suspense, useEffect, useState } from 'react';
import { Drawer, Menu } from 'antd';
import type { MenuProps } from 'antd';
import {
  GithubOutlined,
  MenuOutlined,
  MoonOutlined,
  SearchOutlined,
  SunOutlined,
} from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import type { NavItem } from '../../config/navigation';
import { NAV_ITEMS, REPO_URL } from '../../config/navigation';
import { useThemeMode } from '../../hooks/theme';
import styles from './AppHeader.module.css';

// 搜索面板只在首次打开时加载，弹窗与输入框不进入首屏包
const SearchPalette = lazy(() => import('../SearchPalette'));

/** NavItem 含标签页标题等菜单外字段，按 antd 契约映射出菜单项 */
const menuItems = NAV_ITEMS.map(
  (n): NonNullable<MenuProps['items']>[number] => ({
    key: n.key,
    icon: n.icon,
    label: n.href ? (
      <span className={styles.externalLabel}>
        {n.label}
        <span className={styles.externalArrow} aria-hidden="true">
          ↗
        </span>
      </span>
    ) : (
      n.label
    ),
  }),
);

/**
 * 顶部导航栏（布局组件）：品牌区（点击回首页）+ 主导航菜单 + 主题切换 + GitHub 仓库入口。
 * 自行感知路由：选中项跟随当前路径，点击菜单项完成跳转。
 */
export default function AppHeader() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { mode, toggle } = useThemeMode();
  const themeLabel = mode === 'dark' ? '切换到浅色主题' : '切换到暗色主题';
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchReady, setSearchReady] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const selectedKey = pathname.startsWith('/problem/')
    ? '/archive'
    : pathname.startsWith('/lists/')
      ? '/lists'
      : pathname;

  // 统一处理菜单点击：外链新标签打开，站内跳路由；同时收起移动端抽屉
  const goNav = (item: NavItem) => {
    setNavOpen(false);
    if (item.href) {
      window.open(item.href, '_blank', 'noopener,noreferrer');
      return;
    }
    navigate(item.key);
  };

  // Ctrl/⌘ + K 打开全站搜索
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchReady(true);
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.brand} onClick={() => navigate('/')}>
          <img src="/favicon.svg" alt="AlgoDaily" className={styles.logo} />
          <span className={styles.brandName}>AlgoDaily</span>
          <span className={styles.brandSub}>算法刷题记录</span>
        </div>
        <div className={styles.right}>
          <Menu
            mode="horizontal"
            selectedKeys={[selectedKey]}
            items={menuItems}
            onClick={({ key }) => {
              const item = NAV_ITEMS.find((n) => n.key === key);
              if (item) goNav(item);
            }}
            className={styles.menu}
            disabledOverflow
          />
          <button
            type="button"
            className={styles.iconButton}
            onClick={() => {
              setSearchReady(true);
              setSearchOpen(true);
            }}
            title="搜索（Ctrl + K）"
            aria-label="搜索"
          >
            <SearchOutlined />
          </button>
          <button
            type="button"
            className={styles.iconButton}
            onClick={toggle}
            title={themeLabel}
            aria-label={themeLabel}
          >
            {mode === 'dark' ? <SunOutlined /> : <MoonOutlined />}
          </button>
          <a
            className={styles.iconButton}
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            title="GitHub 仓库"
            aria-label="GitHub 仓库"
          >
            <GithubOutlined />
          </a>
          <button
            type="button"
            className={`${styles.iconButton} ${styles.navToggle}`}
            onClick={() => setNavOpen(true)}
            title="导航菜单"
            aria-label="导航菜单"
          >
            <MenuOutlined />
          </button>
        </div>
      </div>
      {searchReady && (
        <Suspense fallback={null}>
          <SearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
        </Suspense>
      )}
      <Drawer
        open={navOpen}
        onClose={() => setNavOpen(false)}
        placement="right"
        width={240}
        title="导航"
        styles={{ body: { padding: 8 } }}
      >
        <nav className={styles.drawerNav}>
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={
                item.key === selectedKey
                  ? `${styles.drawerItem} ${styles.drawerItemActive}`
                  : styles.drawerItem
              }
              onClick={() => goNav(item)}
            >
              <span className={styles.drawerIcon}>{item.icon}</span>
              <span>
                {item.label}
                {item.href ? ' ↗' : ''}
              </span>
            </button>
          ))}
        </nav>
      </Drawer>
    </header>
  );
}
