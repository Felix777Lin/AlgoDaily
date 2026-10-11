import { useMemo, useState } from 'react';
import { Button, Empty, Tag } from 'antd';
import {
  CheckCircleFilled,
  PlusOutlined,
  RollbackOutlined,
  ThunderboltFilled,
} from '@ant-design/icons';
import RecordCard from '../components/RecordCard';
import RecordFormModal from '../components/RecordFormModal';
import type { SolveRecord } from '../data/types';
import { useCheckins } from '../hooks/useCheckins';
import { addRecord, deleteRecord, getRecords, updateRecord } from '../utils/records';
import { dateKeyBefore, todayKey } from '../utils/daily';
import styles from './TodayPage.module.css';

function formatTodayCn(): string {
  const d = new Date();
  const weekday = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日 · 星期${weekday}`;
}

export default function TodayPage() {
  const { checked, toggle } = useCheckins();
  const [records, setRecords] = useState<SolveRecord[]>(() => getRecords());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SolveRecord | null>(null);
  const today = todayKey();
  const done = checked.has(today);

  const refresh = () => setRecords(getRecords());

  const todayRecords = useMemo(
    () => records.filter((r) => r.date === today),
    [records, today],
  );

  const recentDays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const key = dateKeyBefore(today, i);
        return { key, count: records.filter((r) => r.date === key).length, done: checked.has(key) };
      }),
    [records, checked, today],
  );

  const handleSubmit = (record: SolveRecord) => {
    if (editing) {
      updateRecord(record);
    } else {
      addRecord(record);
    }
    refresh();
    setModalOpen(false);
    setEditing(null);
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h2 className={styles.pageTitle}>今日挑战</h2>
          <p className={styles.pageDate}>{formatTodayCn()}</p>
        </div>
        <div className={styles.headerActions}>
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
              <Button type="text" size="small" icon={<RollbackOutlined />} onClick={() => toggle(today)}>
                撤销
              </Button>
            </>
          ) : (
            <Button icon={<ThunderboltFilled />} onClick={() => toggle(today)}>
              打卡
            </Button>
          )}
        </div>
      </div>

      {todayRecords.length === 0 ? (
        <Empty
          description={done ? '今天已打卡，还没有添加刷题记录' : '今天还没有记录，做完题后点右上角「添加记录」归档'}
          className={styles.empty}
        />
      ) : (
        <div className={styles.list}>
          {todayRecords.map((r) => (
            <RecordCard
              key={r.id}
              record={r}
              defaultNoteOpen
              onEdit={(rec) => {
                setEditing(rec);
                setModalOpen(true);
              }}
              onDelete={(id) => {
                deleteRecord(id);
                refresh();
              }}
            />
          ))}
        </div>
      )}

      <div className={styles.recentPanel}>
        <h3 className={styles.recentTitle}>最近 7 天</h3>
        <div className={styles.recentList}>
          {recentDays.map(({ key, count, done: dayDone }) => (
            <div key={key} className={styles.recentRow}>
              <span className={styles.recentDate}>{key}</span>
              <span className={styles.recentCount}>
                {count > 0 ? `${count} 道题` : '—'}
              </span>
              <span className={styles.recentStatus}>
                {dayDone ? (
                  <CheckCircleFilled className={styles.recentDone} />
                ) : (
                  <span className={styles.recentUndone}>未打卡</span>
                )}
              </span>
            </div>
          ))}
        </div>
      </div>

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
