import { DATA_REPO_URL, REPO_URL } from '../../config/navigation';
import { DAILY_RECORDS } from '../../data/generated/daily-records';
import styles from './AppFooter.module.css';

/** 全站页脚：品牌定位、数据来源、项目仓库、数据更新日期与版权信息 */
export default function AppFooter() {
  const year = new Date().getFullYear();
  const latestDate = DAILY_RECORDS.reduce(
    (latest, record) => (record.date > latest ? record.date : latest),
    '',
  );

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <img src="/favicon.svg" alt="" className={styles.logo} />
          <div>
            <div className={styles.name}>AlgoDaily</div>
            <p className={styles.tagline}>个人算法题解归档</p>
          </div>
        </div>

        <div className={styles.links}>
          <a href={DATA_REPO_URL} target="_blank" rel="noopener noreferrer">
            数据来源 · Felix777Lin/Aigorithm-Contest
            <span aria-hidden="true">↗</span>
          </a>
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
            项目仓库 · Felix777Lin/AlgoDaily
            <span aria-hidden="true">↗</span>
          </a>
        </div>

        <div className={styles.meta}>
          <span>© {year} Felix777Lin. All rights reserved.</span>
          {latestDate && <span>数据更新于 {latestDate} · 每天 00:00 更新（非实时）</span>}
        </div>

        <p className={styles.notice}>
          题目与题面版权归原平台所有，本站仅记录个人题解。
        </p>
      </div>
    </footer>
  );
}
