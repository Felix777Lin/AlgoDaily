import { useEffect } from 'react';
import { DatePicker, AutoComplete, Form, Input, Modal, Select, Switch } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import type { SolveRecord } from '../data/types';
import { CATEGORY_LABELS, DIFFICULTY_LABELS, SOURCE_PRESETS } from '../data/types';
import { newRecordId } from '../utils/records';
import { todayKey } from '../utils/daily';

interface Props {
  open: boolean;
  /** 传入则为编辑该条记录，null/undefined 为新建 */
  initial?: SolveRecord | null;
  /** 新建时的默认日期，默认今天 */
  defaultDate?: string;
  onCancel: () => void;
  onSubmit: (record: SolveRecord) => void;
}

interface FormValues {
  title: string;
  source: string;
  url?: string;
  difficulty: SolveRecord['difficulty'];
  category: SolveRecord['category'];
  tags?: string[];
  date: Dayjs;
  solved: boolean;
  note?: string;
}

export default function RecordFormModal({ open, initial, defaultDate, onCancel, onSubmit }: Props) {
  const [form] = Form.useForm<FormValues>();

  useEffect(() => {
    if (open) {
      form.setFieldsValue(
        initial
          ? {
              title: initial.title,
              source: initial.source,
              url: initial.url,
              difficulty: initial.difficulty,
              category: initial.category,
              tags: initial.tags,
              date: dayjs(initial.date),
              solved: initial.solved,
              note: initial.note,
            }
          : {
              source: undefined,
              url: undefined,
              tags: [],
              date: dayjs(defaultDate ?? todayKey()),
              solved: true,
              note: undefined,
            },
      );
    }
  }, [open, initial, defaultDate, form]);

  const handleOk = () => {
    form.validateFields().then((values: FormValues) => {
      onSubmit({
        id: initial?.id ?? newRecordId(),
        title: values.title.trim(),
        source: (values.source ?? '').trim() || '其他',
        url: values.url?.trim() || undefined,
        difficulty: values.difficulty,
        category: values.category,
        tags: values.tags ?? [],
        date: values.date.format('YYYY-MM-DD'),
        solved: values.solved,
        note: values.note?.trim() ?? '',
      });
      form.resetFields();
    });
  };

  return (
    <Modal
      title={initial ? '编辑记录' : '添加刷题记录'}
      open={open}
      onOk={handleOk}
      onCancel={() => {
        form.resetFields();
        onCancel();
      }}
      okText={initial ? '保存' : '添加'}
      cancelText="取消"
      width={560}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" className="record-form">
        <Form.Item name="title" label="题目名称" rules={[{ required: true, message: '请填写题目名称' }]}>
          <Input placeholder="如：无重复字符的最长子串" />
        </Form.Item>

        <div className="form-row">
          <Form.Item name="source" label="来源">
            <AutoComplete
              options={SOURCE_PRESETS.map((s) => ({ value: s }))}
              placeholder="LeetCode / 洛谷 / 书本…"
              filterOption={(input, option) =>
                (option?.value as string).toLowerCase().includes(input.toLowerCase())
              }
            />
          </Form.Item>
          <Form.Item
            name="url"
            label="题目链接（可选）"
            rules={[{ type: 'url', message: '请填写合法链接' }]}
          >
            <Input placeholder="https://…" />
          </Form.Item>
        </div>

        <div className="form-row">
          <Form.Item name="difficulty" label="难度" rules={[{ required: true, message: '请选择难度' }]}>
            <Select
              placeholder="难度"
              options={Object.entries(DIFFICULTY_LABELS).map(([value, label]) => ({ value, label }))}
            />
          </Form.Item>
          <Form.Item name="category" label="分类" rules={[{ required: true, message: '请选择分类' }]}>
            <Select
              placeholder="算法分类"
              options={Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ value, label }))}
            />
          </Form.Item>
        </div>

        <Form.Item name="tags" label="标签">
          <Select mode="tags" open={false} placeholder="回车添加标签，如：滑动窗口" />
        </Form.Item>

        <div className="form-row">
          <Form.Item name="date" label="完成日期" rules={[{ required: true, message: '请选择日期' }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="solved" label="解题情况" valuePropName="checked">
            <Switch
              checkedChildren="独立解出"
              unCheckedChildren="看了题解"
            />
          </Form.Item>
        </div>

        <Form.Item name="note" label="解题笔记（支持 Markdown 与 $公式$，可留空）">
          <Input.TextArea rows={6} placeholder={'思路摘要、踩坑点……'} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
