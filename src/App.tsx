import { Layout, Menu } from 'antd';
import { CalendarOutlined, AppstoreOutlined, FireOutlined } from '@ant-design/icons';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import TodayPage from './pages/TodayPage';
import ArchivePage from './pages/ArchivePage';
import CheckinPage from './pages/CheckinPage';
import styles from './App.module.css';

const { Header, Content } = Layout;

const NAV_ITEMS = [
  { key: '/', icon: <CalendarOutlined />, label: '今日挑战' },
  { key: '/archive', icon: <AppstoreOutlined />, label: '归档' },
  { key: '/checkin', icon: <FireOutlined />, label: '打卡' },
];

export default function App() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <Layout className={styles.layout}>
      <Header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.brand} onClick={() => navigate('/')}>
            <img src="/favicon.svg" alt="AlgoDaily" className={styles.logo} />
            <span className={styles.brandName}>AlgoDaily</span>
            <span className={styles.brandSub}>每日算法挑战</span>
          </div>
          <Menu
            mode="horizontal"
            selectedKeys={[pathname]}
            items={NAV_ITEMS}
            onClick={({ key }) => navigate(key)}
            className={styles.menu}
            disabledOverflow
          />
        </div>
      </Header>
      <Content className={styles.content}>
        <div className={styles.container}>
          <Routes>
            <Route path="/" element={<TodayPage />} />
            <Route path="/archive" element={<ArchivePage />} />
            <Route path="/checkin" element={<CheckinPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </Content>
    </Layout>
  );
}
