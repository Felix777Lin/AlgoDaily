import type { ReactNode } from 'react';
import {
  BarChartOutlined,
  CalendarOutlined,
  CodeOutlined,
  FolderOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';

export interface NavItem {
  /** 路由路径，同时作为菜单选中 key */
  key: string;
  icon: ReactNode;
  label: string;
  /** 浏览器标签页标题 */
  title: string;
  /** 外部链接：存在时点击在新标签页打开，不参与路由 */
  href?: string;
}

/** 算法模板站（独立项目，部署在 GitHub Pages） */
export const TEMPLATE_URL = 'https://felix777lin.github.io/AlgoVault/';

/**
 * 全站导航配置：主导航菜单、路由表、标签页标题三处共用。
 * 新增页面时在此加一项，再到 App.tsx 注册懒加载路由即可。
 */
export const NAV_ITEMS: NavItem[] = [
  { key: '/', icon: <CalendarOutlined />, label: '日常', title: '日常' },
  { key: '/archive', icon: <FolderOutlined />, label: '归档', title: '归档' },
  { key: '/lists', icon: <UnorderedListOutlined />, label: '题单', title: '题单' },
  {
    key: TEMPLATE_URL,
    href: TEMPLATE_URL,
    icon: <CodeOutlined />,
    label: '模板',
    title: '模板',
  },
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

/** 单个题单文档地址（题单 id 即数据源仓库的专题文件夹名） */
export function listPath(id: string): string {
  return `/lists/${encodeURIComponent(id)}`;
}
