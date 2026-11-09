import { Alert, Spin } from 'antd';
import styles from './PageStatus.module.css';

interface Props {
  /** 为 true 时独占整页渲染居中加载态（用于页面早退分支） */
  loading?: boolean;
  /** 非 null 时在页头下方渲染错误提示条（不阻塞页面其余内容） */
  error?: string | null;
  /** 加载文案 */
  loadingText?: string;
}

/**
 * 页面异步状态：加载中 → 全页居中 Spin；失败 → 数据库错误 Alert。
 * 两种状态互斥，加载优先。正常渲染分支只需传 error 展示错误条。
 */
export default function PageStatus({ loading, error, loadingText = '正在加载数据…' }: Props) {
  if (loading) {
    return (
      <div className={styles.loading}>
        <Spin tip={loadingText} size="large" />
      </div>
    );
  }
  if (error) {
    return <Alert type="error" showIcon message="数据库连接失败" description={error} />;
  }
  return null;
}
