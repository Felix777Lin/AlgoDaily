import type { ReactNode } from 'react';
import {
  AppstoreOutlined,
  BarChartOutlined,
  CalendarOutlined,
} from '@ant-design/icons';

export interface NavItem {
  /** 路由路径，同时作为菜单选中 key */
  key: string;
  icon: ReactNode;
  label: string;
  /** 浏览器标签页标题 */
  title: string;
}

/**
 * 全站导航配置：主导航菜单、路由表、标签页标题三处共用。
 * 新增页面时在此加一项，再到 App.tsx 注册懒加载路由即可。
 */
export const NAV_ITEMS: NavItem[] = [
  { key: '/', icon: <CalendarOutlined />, label: '今日挑战', title: '今日挑战' },
  { key: '/archive', icon: <AppstoreOutlined />, label: '归档', title: '归档' },
  { key: '/stats', icon: <BarChartOutlined />, label: '统计', title: '统计' },
];

/** 远程仓库地址：建好 GitHub 仓库后替换为实际地址 */
export const REPO_URL = 'https://github.com/Felix777Lin/AlgoDaily';
