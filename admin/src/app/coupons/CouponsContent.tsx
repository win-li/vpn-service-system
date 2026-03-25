'use client';

import { useEffect, useState } from 'react';
import { Table, Card, Button, Tag, Space, message, Modal, Form, Input, Select, InputNumber, Popconfirm } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { api } from '@/lib/api';

export default function CouponsContent() {
  const [loading, setLoading] = useState(false);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    loadCoupons();
  }, []);

  async function loadCoupons() {
    try {
      setLoading(true);
      const data = await api.getCoupons();
      setCoupons(data.coupons || []);
    } catch (error: any) {
      message.error(error.message || '加载失败');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(values: any) {
    try {
      await api.createCoupon(values);
      message.success('创建成功');
      setModalVisible(false);
      form.resetFields();
      loadCoupons();
    } catch (error: any) {
      message.error(error.message || '创建失败');
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.deleteCoupon(id);
      message.success('删除成功');
      loadCoupons();
    } catch (error: any) {
      message.error(error.message || '删除失败');
    }
  }

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <h1 style={{ margin: 0 }}>优惠券管理</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalVisible(true)}>
          创建优惠券
        </Button>
      </div>
      
      <Card>
        <Table
          dataSource={coupons}
          rowKey="id"
          loading={loading}
          columns={[
            { title: '优惠码', dataIndex: 'code', key: 'code' },
            { 
              title: '类型', 
              dataIndex: 'type', 
              key: 'type',
              render: (v) => v === 'percent' ? '百分比' : '固定金额'
            },
            { 
              title: '折扣', 
              dataIndex: 'value', 
              key: 'value',
              render: (v, record: any) => record.type === 'percent' ? `${v}%` : `¥${v}`
            },
            { title: '最低金额', dataIndex: 'min_amount', key: 'min_amount', render: (v) => v ? `¥${v}` : '-' },
            { title: '使用次数', dataIndex: 'used_count', key: 'used_count' },
            { title: '最大次数', dataIndex: 'max_uses', key: 'max_uses', render: (v) => v || '无限' },
            { 
              title: '状态', 
              dataIndex: 'status', 
              key: 'status',
              render: (v) => {
                const colors: any = { active: 'green', disabled: 'red', expired: 'orange' };
                const texts: any = { active: '有效', disabled: '已禁用', expired: '已过期' };
                return <Tag color={colors[v]}>{texts[v] || v}</Tag>;
              }
            },
            { 
              title: '有效期', 
              key: 'valid',
              render: (_, record: any) => (
                <span>
                  {new Date(record.valid_from).toLocaleDateString()} ~ {new Date(record.valid_to).toLocaleDateString()}
                </span>
              )
            },
            {
              title: '操作',
              key: 'action',
              render: (_, record: any) => (
                <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.id)}>
                  <Button danger size="small" icon={<DeleteOutlined />} />
                </Popconfirm>
              )
            }
          ]}
        />
      </Card>

      <Modal
        title="创建优惠券"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={() => form.submit()}
      >
        <Form form={form} onFinish={handleCreate} layout="vertical">
          <Form.Item name="type" label="类型" rules={[{ required: true }]} initialValue="percent">
            <Select options={[
              { label: '百分比折扣', value: 'percent' },
              { label: '固定金额', value: 'fixed' },
            ]} />
          </Form.Item>
          <Form.Item name="value" label="折扣值" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} placeholder="百分比填 10 表示 10% 折扣" />
          </Form.Item>
          <Form.Item name="minAmount" label="最低订单金额">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="maxUses" label="最大使用次数">
            <InputNumber min={0} style={{ width: '100%' }} placeholder="不填表示无限" />
          </Form.Item>
          <Form.Item name="validDays" label="有效天数" rules={[{ required: true }]} initialValue={30}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}