import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Button, Collapse, Empty, Spin, Tag, message } from 'antd';
import {
  CheckCircleFilled,
  CloudUploadOutlined,
  PlusOutlined,
  RightOutlined,
  RollbackOutlined,
  ThunderboltFilled,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import RecordCard from '../components/RecordCard';
import RecordFormModal from '../components/RecordFormModal';
import Heatmap from '../components/Heatmap';
import PageHeader from '../components/common/PageHeader';
import PageStatus from '../components/common/PageStatus';
import Panel from '../components/common/Panel';
import type { SolveRecord } from '../data/types';
import { pickDailyProblem } from '../data/problems';
import { useCheckins } from '../hooks/useCheckins';
import { useRecords } from '../hooks/useRecords';
import { migrateLocal, readLocalBackup } from '../api/client';
import { errMsg } from '../utils/error';
import { countByDate } from '../utils/heatmap';
import { parseDate, todayCn, todayKey } from '../utils/daily';
import styles from './TodayPage.module.css';

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

/** 日期键 → 「10月12日 · 星期一」 */
function dayLabel(dateKey: string): string {
  const d = parseDate(dateKey);
  return `${d.getMonth() + 1}月${d.getDate()}日 · 星期${WEEKDAYS[d.getDay()]}`;
}

/** 无限滚动：初始加载的天数与每次触底增量和均为「有记录的日期组」个数 */
const INITIAL_DAYS = 7;

export default function TodayPage() {
  const navigate = useNavigate();
  const { records, loading, error, reload, submitRecord, deleteRecord } = useRecords();
  const { checked, toggle, loading: checkinsLoading } = useCheckins();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SolveRecord | null>(null);
  const [migrating, setMigrating] = useState(false);
  const today = todayKey();
  const done = checked.has(today);
  const dailyProblem = useMemo(() => pickDailyProblem(today), [today]);

  // 全部有记录的日期分组（降序），空日期不产生组
  const dayGroups = useMemo(() => {
    const map = new Map<string, SolveRecord[]>();
    for (const r of records) {
      const list = map.get(r.date) ?? [];
      list.push(r);
      map.set(r.date, list);
    }
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [records]);

  // 无限滚动：已展开加载的天数（按「有记录的日期组」计）
  const [visibleCount, setVisibleCount] = useState(INITIAL_DAYS);
  const visibleGroups = dayGroups.slice(0, visibleCount);
  const hasMore = visibleCount < dayGroups.length;

  // 触底哨兵进入视口 → 多加载一天（IntersectionObserver，避免 scroll 监听）
  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) setVisibleCount((c) => c + 1);
      },
      { rootMargin: '240px' }, // 提前预载，滚动到附近就开始加载
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore]);

  // 折叠状态：今天默认展开，其余默认折叠；用户点击可自由切换
  const [activeKeys, setActiveKeys] = useState<string[]>([today]);

  const heatmapCounts = useMemo(() => countByDate(records), [records]);

  // 仅当浏览器里还留有未迁移的旧数据时显示迁移入口
  const hasLocalBackup = useMemo(() => {
    const backup = readLocalBackup();
    return backup.records.length + backup.checkins.length > 0;
  }, [records]);

  const handleMigrate = async () => {
    setMigrating(true);
    try {
      const result = await migrateLocal();
      message.success(`迁移完成：${result.records} 条记录、${result.checkins} 天打卡已写入数据库`);
      await reload();
    } catch (e) {
      message.error(errMsg(e, '迁移失败'));
    } finally {
      setMigrating(false);
    }
  };

  const handleSubmit = async (record: SolveRecord) => {
    try {
      await submitRecord(record, !!editing);
      setModalOpen(false);
      setEditing(null);
    } catch (e) {
      message.error(errMsg(e, '保存失败'));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteRecord(id);
    } catch (e) {
      message.error(errMsg(e, '删除失败'));
    }
  };

  const handleToggle = async () => {
    try {
      await toggle(today);
    } catch (e) {
      message.error(errMsg(e, '打卡失败'));
    }
  };

  if (loading || checkinsLoading) {
    return <PageStatus loading loadingText="正在加载数据…" />;
  }

  return (
    <div>
      <PageHeader
        title="今日挑战"
        sub={todayCn()}
        actions={
          <>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
            >
              添加记录
            </Button>
            {done ? (
              <>
                <Tag icon={<CheckCircleFilled />} color="success" className={styles.doneTag}>
                  今日已打卡
                </Tag>
                <Button type="text" size="small" icon={<RollbackOutlined />} onClick={handleToggle}>
                  撤销
                </Button>
              </>
            ) : (
              <Button icon={<ThunderboltFilled />} onClick={handleToggle}>
                打卡
              </Button>
            )}
          </>
        }
      />

      {dailyProblem && (
        <Panel title="今日题目" className={styles.dailyPanel}>
          <div className={styles.dailyRow}>
            <div>
              <div className={styles.dailyTitle}>
                {dailyProblem.index && <span className={styles.dailyIndex}>{dailyProblem.index}.</span>}
                {dailyProblem.title}
              </div>
              <div className={styles.dailyMeta}>
                {[dailyProblem.source, dailyProblem.number].filter(Boolean).join(' · ')}
              </div>
            </div>
            <Button
              type="primary"
              ghost
              icon={<RightOutlined />}
              iconPosition="end"
              onClick={() => navigate(`/problems/${dailyProblem.id}`)}
            >
              查看题面
            </Button>
          </div>
        </Panel>
      )}

      <Panel title={`刷题热力图（${today.slice(0, 4)} 年）`} className={styles.heatmapPanel}>
        <Heatmap counts={heatmapCounts} year={Number(today.slice(0, 4))} />
      </Panel>

      {hasLocalBackup && (
        <Alert
          type="info"
          showIcon
          icon={<CloudUploadOutlined />}
          message="检测到浏览器本地留有旧数据（localStorage）"
          description="一键把它们迁移进 MySQL 数据库，此后所有设备共用同一份数据，浏览器清缓存也不会丢。迁移成功后本地旧数据会自动清除。"
          action={
            <Button type="primary" size="small" loading={migrating} onClick={handleMigrate}>
              一键迁移
            </Button>
          }
          className={styles.migrateAlert}
        />
      )}

      <PageStatus error={error} />

      {dayGroups.length === 0 ? (
        <Empty
          description={done ? '今天已打卡，还没有添加刷题记录' : '今天还没有记录，做完题后点右上角「添加记录」归档'}
          className={styles.empty}
        />
      ) : (
        <Collapse
          ghost
          className={styles.dayCollapse}
          activeKey={activeKeys}
          onChange={(keys) => setActiveKeys(Array.isArray(keys) ? keys : [keys])}
          items={visibleGroups.map(([date, list]) => ({
            key: date,
            label: (
              <span className={styles.dayHead}>
                <span className={date === today ? styles.dayName : `${styles.dayName} ${styles.dayNamePast}`}>
                  {date === today ? '今天' : dayLabel(date)}
                </span>
                <span className={styles.dayCount}>{list.length} 题</span>
                {checked.has(date) ? (
                  <CheckCircleFilled className={styles.dayDone} title="已打卡" />
                ) : null}
              </span>
            ),
            children: (
              <div className={styles.list}>
                {list.map((r) => (
                  <RecordCard
                    key={r.id}
                    record={r}
                    defaultNoteOpen={date === today}
                    onCategoryClick={(c) => navigate(`/archive?cat=${c}`)}
                    onTagClick={(t) => navigate(`/archive?tag=${encodeURIComponent(t)}`)}
                    onEdit={(rec) => {
                      setEditing(rec);
                      setModalOpen(true);
                    }}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            ),
          }))}
        />
      )}

      {/* 无限滚动：触底哨兵 + 底部结束语 */}
      {hasMore && <div ref={sentinelRef} className={styles.sentinel}><Spin /></div>}
      {!hasMore && dayGroups.length > 0 && (
        <div className={styles.endMark}>已加载全部 · 共 {records.length} 条记录</div>
      )}

      <RecordFormModal
        open={modalOpen}
        initial={editing}
        defaultDate={today}
        onCancel={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
