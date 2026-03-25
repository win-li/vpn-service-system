'use client';

import { useEffect, useState } from 'react';
import { Card, Row, Col, Statistic, Table, Spin, message } from 'antd';
import { UserOutlined, GlobalOutlined, ShoppingCartOutlined, DollarOutlined, LineChartOutlined } from '@ant-design/icons';
import { api } from '@/lib/api';

export default function DashboardContent() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    users: 0,
    nodes: 0,
    orders: 0,
    revenue: 0,
    totalTraffic: 0,
    todayTraffic: 0,
  });
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [trafficData, setTrafficData] = useState<{date: string, value: number}[]>([]);

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    try {
      setLoading(true);
      
      const [nodeStats, ordersData] = await Promise.all([
        api.getNodeStats().catch(() => ({ stats: { total: 0, active: 0 } })),
        api.getOrders({ limit: 5 }).catch(() => ({ orders: [], total: 0 })),
      ]);

      setStats({
        users: 0,
        nodes: nodeStats.stats?.total || 0,
        orders: ordersData.total || 0,
        revenue: 0,
        totalTraffic: 0,
        todayTraffic: 0,
      });

      setRecentOrders(ordersData.orders || []);
      
      // 模拟流量数据（实际应从API获取）
      setTrafficData([
        { date: '周一', value: 120 },
        { date: '周二', value: 180 },
        { date: '周三', value: 150 },
        { date: '周四', value: 200 },
        { date: '周五', value: 170 },
        { date: '周六', value: 90 },
        { date: '周日', value: 110 },
      ]);
    } catch (error: any) {
      message.error(error.message || '加载数据失败');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ marginBottom: 24 }}>仪表盘</h1>
      
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic title="用户总数" value={stats.users} prefix={<UserOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="节点数量" value={stats.nodes} prefix={<GlobalOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="订单数量" value={stats.orders} prefix={<ShoppingCartOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="总收入" value={stats.revenue} prefix={<DollarOutlined />} precision={2} />
          </Card>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={12}>
          <Card title="流量趋势（近7天）" extra={<LineChartOutlined />}>
            <div style={{ height: 200, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', padding: '20px 0' }}>
              {trafficData.map((item, index) => (
                <div key={index} style={{ textAlign: 'center' }}>
                  <div 
                    style={{ 
                      width: 30, 
                      height: item.value, 
                      background: 'linear-gradient(180deg, #667eea 0%, #764ba2 100%)',
                      borderRadius: 4,
                      marginBottom: 8,
                    }} 
                  />
                  <div style={{ fontSize: 12, color: '#666' }}>{item.date}</div>
                  <div style={{ fontSize: 10, color: '#999' }}>{item.value}GB</div>
                </div>
              ))}
            </div>
          </Card>
        </Col>
        <Col span={12}>
          <Card title="节点状态">
            <div style={{ height: 200 }}>
              <Row gutter={[16, 16]}>
                <Col span={12}>
                  <Statistic title="活跃节点" value={stats.nodes} suffix="个" valueStyle={{ color: '#52c41a' }} />
                </Col>
                <Col span={12}>
                  <Statistic title="总流量" value={stats.totalTraffic} suffix="GB" />
                </Col>
                <Col span={12}>
                  <Statistic title="今日流量" value={stats.todayTraffic} suffix="GB" valueStyle={{ color: '#1890ff' }} />
                </Col>
                <Col span={12}>
                  <Statistic title="在线用户" value={0} suffix="人" valueStyle={{ color: '#722ed1' }} />
                </Col>
              </Row>
            </div>
          </Card>
        </Col>
      </Row>

      <Card title="最近订单">
        <Table
          dataSource={recentOrders}
          rowKey="id"
          columns={[
            { title: '订单号', dataIndex: 'order_no', key: 'order_no' },
            { title: '用户', dataIndex: 'user_email', key: 'user_email' },
            { title: '套餐', dataIndex: 'package_name', key: 'package_name' },
            { title: '金额', dataIndex: 'amount', key: 'amount', render: (v) => `¥${v}` },
            { 
              title: '状态', 
              dataIndex: 'status', 
              key: 'status',
              render: (v) => {
                const colors: any = { pending: 'orange', paid: 'green', cancelled: 'red' };
                return <span style={{ color: colors[v] }}>{v}</span>;
              }
            },
          ]}
          pagination={false}
        />
      </Card>
    </div>
  );
}