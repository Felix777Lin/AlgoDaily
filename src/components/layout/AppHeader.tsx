import { Menu } from 'antd';
import type { MenuProps } from 'antd';
import { GithubOutlined } from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import { NAV_ITEMS, REPO_URL } from '../../config/navigation';
import styles from './AppHeader.module.css';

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
 * 顶部导航栏（布局组件）：品牌区（点击回首页）+ 主导航菜单 + GitHub 仓库入口。
 * 自行感知路由：选中项跟随当前路径，点击菜单项完成跳转。
 */
export default function AppHeader() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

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
            selectedKeys={[pathname.startsWith('/problem/') ? '/archive' : pathname]}
            items={menuItems}
            onClick={({ key }) => {
              const item = NAV_ITEMS.find((n) => n.key === key);
              if (item?.href) {
                window.open(item.href, '_blank', 'noopener,noreferrer');
                return;
              }
              navigate(key);
            }}
            className={styles.menu}
            disabledOverflow
          />
          <a
            className={styles.githubLink}
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            title="GitHub 仓库"
            aria-label="GitHub 仓库"
          >
            <GithubOutlined />
          </a>
        </div>
      </div>
    </header>
  );
}
