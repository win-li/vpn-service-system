'use client';

import { useEffect, useState } from 'react';
import { Table, Card, Tag, message, Statistic, Row, Col } from 'antd';
import { api } from '@/lib/api';

export default function RechargesContent() {
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [stats, setStats] = useState({ totalAmount: 0, todayAmount: 0, monthAmount: 0 });

  useEffect(() => {
    loadOrders();
  }, [page]);

  async function loadOrders() {
    try {
      setLoading(true);
      const data = await api.getOrders({ page, limit: 20 });
      const paidOrders = (data.orders || []).filter((o: any) => o.status === 'paid');
      setOrders(paidOrders);
      setTotal(data.total || 0);
      
      // 计算统计
      const totalAmount = paidOrders.reduce((sum: number, o: any) => sum + (o.amount || 0), 0);
      setStats({ totalAmount, todayAmount: 0, monthAmount: 0 });
    } catch (error: any) {
      message.error(error.message || '加载失败');
    } finally {
      setLoading(false);
    }
  }

  const methodTexts: any = {
    wechat: '微信支付',
    alipay: '支付宝',
    usdt: 'USDT',
  };

  return (
    <div>
      <h1 style={{ marginBottom: 24 }}>充值记录</h1>
      
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={8}>
          <Card>
            <Statistic title="总收入" value={stats.totalAmount} prefix="¥" precision={2} />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic title="今日收入" value={stats.todayAmount} prefix="¥" precision={2} />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic title="本月收入" value={stats.monthAmount} prefix="¥" precision={2} />
          </Card>
        </Col>
      </Row>
      
      <Card>
        <Table
          dataSource={orders}
          rowKey="id"
          loading={loading}
          columns={[
            { 
              title: '时间', 
              dataIndex: 'paid_at', 
              key: 'paid_at',
              render: (v) => v ? new Date(v).toLocaleString('zh-CN') : '-'
            },
            { title: '订单号', dataIndex: 'order_no', key: 'order_no' },
            { title: '用户', dataIndex: 'user_email', key: 'user_email' },
            { title: '套餐', dataIndex: 'package_name', key: 'package_name' },
            { 
              title: '金额', 
              dataIndex: 'amount', 
              key: 'amount',
              render: (v) => <span style={{ color: '#52c41a', fontWeight: 'bold' }}>¥{v}</span>
            },
            { 
              title: '支付方式', 
              dataIndex: 'payment_method', 
              key: 'payment_method',
              render: (v) => <Tag color="blue">{methodTexts[v] || v}</Tag>
            },
            { 
              title: '交易号', 
              dataIndex: 'transaction_id', 
              key: 'transaction_id',
              render: (v) => v || '-'
            },
          ]}
          pagination={{
            current: page,
            total,
            pageSize: 20,
            onChange: setPage,
          }}
        />
      </Card>
    </div>
  );
}