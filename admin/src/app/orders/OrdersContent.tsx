'use client';

import { useEffect, useState } from 'react';
import { Table, Card, Tag, message } from 'antd';
import { api } from '@/lib/api';

export default function OrdersContent() {
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  useEffect(() => {
    loadOrders();
  }, [page]);

  async function loadOrders() {
    try {
      setLoading(true);
      const data = await api.getOrders({ page, limit: 10 });
      setOrders(data.orders || []);
      setTotal(data.total || 0);
    } catch (error: any) {
      message.error(error.message || '加载失败');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1 style={{ marginBottom: 24 }}>订单管理</h1>
      
      <Card>
        <Table
          dataSource={orders}
          rowKey="id"
          loading={loading}
          columns={[
            { title: '订单号', dataIndex: 'order_no', key: 'order_no' },
            { title: '用户', dataIndex: 'user_email', key: 'user_email' },
            { title: '套餐', dataIndex: 'package_name', key: 'package_name' },
            { title: '金额', dataIndex: 'amount', key: 'amount', render: (v) => `¥${v}` },
            { title: '支付方式', dataIndex: 'payment_method', key: 'payment_method' },
            { 
              title: '状态', 
              dataIndex: 'status', 
              key: 'status',
              render: (v) => {
                const colors: any = { pending: 'orange', paid: 'green', cancelled: 'red', refunded: 'default' };
                const texts: any = { pending: '待支付', paid: '已支付', cancelled: '已取消', refunded: '已退款' };
                return <Tag color={colors[v]}>{texts[v] || v}</Tag>;
              }
            },
            { 
              title: '创建时间', 
              dataIndex: 'created_at', 
              key: 'created_at',
              render: (v) => new Date(v).toLocaleString('zh-CN')
            },
          ]}
          pagination={{
            current: page,
            total,
            pageSize: 10,
            onChange: setPage,
          }}
        />
      </Card>
    </div>
  );
}