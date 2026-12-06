import type { ReactNode } from 'react';
import {
  AppstoreOutlined,
  BarChartOutlined,
  HomeOutlined,
  UnorderedListOutlined,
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
  { key: '/', icon: <HomeOutlined />, label: '日常', title: '日常' },
  { key: '/archive', icon: <AppstoreOutlined />, label: '归档', title: '归档' },
  { key: '/lists', icon: <UnorderedListOutlined />, label: '题单', title: '题单' },
  { key: '/stats', icon: <BarChartOutlined />, label: '统计', title: '统计' },
];

/** 本站源码仓库 */
export const REPO_URL = 'https://github.com/Felix777Lin/AlgoDaily';

/** 数据源仓库：每日刷题代码与题解的上游（Daily_Problems 目录） */
export const DATA_REPO_URL =
  'https://github.com/Felix777Lin/Aigorithm-Contest/tree/main/Daily_Problems';

/** 单题详情地址（统一 encode，避免各处手写 /problem/...） */
export function problemPath(id: string): string {
  return `/problem/${encodeURIComponent(id)}`;
}
