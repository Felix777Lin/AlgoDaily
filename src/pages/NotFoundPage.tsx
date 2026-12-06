import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import styles from './NotFoundPage.module.css';

/** 404：未知路径不再悄悄跳回首页，明确告知访问者地址无效 */
export default function NotFoundPage() {
  useEffect(() => {
    document.title = '页面不存在 · AlgoDaily';
  }, []);

  return (
    <div className={styles.wrap}>
      <div className={styles.code}>404</div>
      <h1 className={styles.title}>页面不存在</h1>
      <p className={styles.desc}>链接可能已失效，或地址输入有误。</p>
      <div className={styles.actions}>
        <Link className={styles.primary} to="/">
          回到首页
        </Link>
        <Link className={styles.secondary} to="/archive">
          浏览归档
        </Link>
      </div>
    </div>
  );
}
