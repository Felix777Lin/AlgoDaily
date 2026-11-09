import { useMemo } from 'react';
import { ActivityCalendar, type Activity } from 'react-activity-calendar';
import 'react-activity-calendar/tooltips.css';
import { formatDate } from '../utils/daily';
import styles from './Heatmap.module.css';

interface Props {
  /**
   * 每日次数表：日期键 YYYY-MM-DD → 当天次数（如刷题数、GitHub 提交数）。
   * 未出现在表中的日期视为 0，不做任何推断或补数。
   */
  counts: Record<string, number>;
  /** 展示的自然年（1 月 1 日 ~ 12 月 31 日），默认当前年 */
  year?: number;
}

/** 色阶取 antd blue 色板（blue-2/3/5/6），与全局主色一致；0 档为 GitHub 空格色 */
const THEME = {
  light: ['#ebedf0', '#bae0ff', '#91caff', '#4096ff', '#1677ff'],
};

/** 次数 → 档位（0=无记录；1/2-3/4-6/7+ 四档递进） */
function levelOf(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  if (count <= 6) return 3;
  return 4;
}

/**
 * 刷题热力图：GitHub 风格贡献日历的「自然年」视图，全部渲染能力
 * （周一对齐、月份标签、tooltip、图例、窄屏滚动）均交给成熟库
 * react-activity-calendar，本组件只负责把全年日期与次数合并成库要求的数组。
 * 今天之后的未来日期为 0 档灰格；年初/年末不足一周的留白由库按周列自动处理。
 */
export default function Heatmap({ counts, year = new Date().getFullYear() }: Props) {
  const data = useMemo<Activity[]>(() => {
    const list: Activity[] = [];
    const cursor = new Date(year, 0, 1);
    const end = new Date(year, 11, 31);
    while (cursor <= end) {
      const date = formatDate(cursor);
      const count = counts[date] ?? 0;
      list.push({ date, count, level: levelOf(count) });
      cursor.setDate(cursor.getDate() + 1);
    }
    return list;
  }, [counts, year]);

  return (
    <ActivityCalendar
      data={data}
      colorScheme="light"
      theme={THEME}
      weekStart={1}
      blockSize={11}
      blockMargin={3}
      blockRadius={2}
      fontSize={12}
      showWeekdayLabels={['mon', 'wed', 'fri']}
      labels={{
        weekdays: ['日', '一', '二', '三', '四', '五', '六'],
        months: [
          '1月', '2月', '3月', '4月', '5月', '6月',
          '7月', '8月', '9月', '10月', '11月', '12月',
        ],
        totalCount: '共 {{count}} 次',
        legend: { less: '少', more: '多' },
      }}
      tooltips={{
        activity: {
          text: (a) => `${a.date} · ${a.count > 0 ? `${a.count} 次` : '无记录'}`,
        },
      }}
      className={styles.calendar}
    />
  );
}
