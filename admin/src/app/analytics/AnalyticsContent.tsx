'use client';

import { useEffect, useState } from 'react';
import { Card, Row, Col, Statistic, Spin, message, Select } from 'antd';
import { UserOutlined, DollarOutlined, CloudOutlined, ShoppingCartOutlined, GlobalOutlined } from '@ant-design/icons';
import { api } from '@/lib/api';

export default function AnalyticsContent() {
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<any>(null);
  const [userGrowth, setUserGrowth] = useState<any[]>([]);
  const [revenueTrend, setRevenueTrend] = useState<any[]>([]);
  const [trafficTrend, setTrafficTrend] = useState<any[]>([]);
  const [nodePerformance, setNodePerformance] = useState<any[]>([]);
  const [packageSales, setPackageSales] = useState<any[]>([]);
  const [days, setDays] = useState(30);

  useEffect(() => {
    loadAnalytics();
  }, [days]);

  async function loadAnalytics() {
    try {
      setLoading(true);
      const [overviewData, userGrowthData, revenueData, trafficData, nodeData, packageData] = await Promise.all([
        api.getAnalyticsOverview().catch(() => null),
        api.getUserGrowth(days).catch(() => []),
        api.getRevenueTrend(days).catch(() => []),
        api.getTrafficTrend(days).catch(() => []),
        api.getNodePerformance().catch(() => []),
        api.getPackageSales().catch(() => []),
      ]);
      
      setOverview(overviewData);
      setUserGrowth(userGrowthData);
      setRevenueTrend(revenueData);
      setTrafficTrend(trafficData);
      setNodePerformance(nodeData);
      setPackageSales(packageData);
    } catch (error: any) {
      message.error(error.message || '加载失败');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}>
        <Spin size="large" />
      </div>
    );
  }

  // 计算图表最大值
  const maxUserGrowth = Math.max(...userGrowth.map(d => d.newUsers), 1);
  const maxTotalUsers = Math.max(...userGrowth.map(d => d.totalUsers), 1);
  const maxRevenue = Math.max(...revenueTrend.map(d => d.revenue), 1);
  const maxTraffic = Math.max(...trafficTrend.map(d => d.total), 1);

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0 }}>数据分析</h1>
        <Select value={days} onChange={setDays} style={{ width: 120 }}>
          <Select.Option value={7}>最近 7 天</Select.Option>
          <Select.Option value={14}>最近 14 天</Select.Option>
          <Select.Option value={30}>最近 30 天</Select.Option>
          <Select.Option value={90}>最近 90 天</Select.Option>
        </Select>
      </div>

      {/* 概览统计 */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic 
              title="总用户" 
              value={overview?.totalUsers || 0} 
              prefix={<UserOutlined />}
              suffix={<span style={{ fontSize: 14, color: '#52c41a', marginLeft: 8 }}>+{overview?.newUsersToday || 0} 今日</span>}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic 
              title="总收入" 
              value={overview?.totalRevenue || 0} 
              prefix={<DollarOutlined />}
              precision={2}
              suffix={<span style={{ fontSize: 14, color: '#52c41a', marginLeft: 8 }}>+¥{overview?.todayRevenue || 0} 今日</span>}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic 
              title="总流量" 
              value={((overview?.totalTraffic || 0) / 1024 / 1024 / 1024).toFixed(2)} 
              prefix={<CloudOutlined />}
              suffix="GB"
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic 
              title="订单数" 
              value={overview?.totalOrders || 0} 
              prefix={<ShoppingCartOutlined />}
              suffix={<span style={{ fontSize: 14, color: '#faad14', marginLeft: 8 }}>{overview?.pendingOrders || 0} 待处理</span>}
            />
          </Card>
        </Col>
      </Row>

      {/* 用户增长趋势 */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={12}>
          <Card title="用户增长趋势">
            <div style={{ height: 250 }}>
              {/* 柱状图 - 新用户 */}
              <div style={{ marginBottom: 8, fontSize: 12, color: '#666' }}>新用户数</div>
              <div style={{ display: 'flex', alignItems: 'flex-end', height: 100, gap: 2 }}>
                {userGrowth.slice(-14).map((d, i) => (
                  <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <div 
                      style={{ 
                        width: '100%', 
                        height: `${(d.newUsers / maxUserGrowth) * 100}%`,
                        minHeight: d.newUsers > 0 ? 4 : 0,
                        background: 'linear-gradient(180deg, #667eea 0%, #764ba2 100%)',
                        borderRadius: 2,
                      }} 
                    />
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#999', marginTop: 4 }}>
                {userGrowth.slice(-14).filter((_, i) => i % 2 === 0).map((d, i) => (
                  <span key={i}>{d.date.slice(5)}</span>
                ))}
              </div>
              
              {/* 折线图 - 总用户 */}
              <div style={{ marginTop: 16, fontSize: 12, color: '#666' }}>累计用户</div>
              <svg width="100%" height="80" style={{ display: 'block' }}>
                <polyline
                  fill="none"
                  stroke="#52c41a"
                  strokeWidth="2"
                  points={userGrowth.slice(-14).map((d, i) => 
                    `${(i / 13) * 100}%,${80 - (d.totalUsers / maxTotalUsers) * 70}%`
                  ).join(' ')}
                />
              </svg>
            </div>
          </Card>
        </Col>
        
        <Col span={12}>
          <Card title="收入趋势">
            <div style={{ height: 250 }}>
              <div style={{ marginBottom: 8, fontSize: 12, color: '#666' }}>每日收入 (¥)</div>
              <div style={{ display: 'flex', alignItems: 'flex-end', height: 180, gap: 2 }}>
                {revenueTrend.slice(-14).map((d, i) => (
                  <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <div 
                      style={{ 
                        width: '100%', 
                        height: `${(d.revenue / maxRevenue) * 100}%`,
                        minHeight: d.revenue > 0 ? 4 : 0,
                        background: 'linear-gradient(180deg, #52c41a 0%, #73d13d 100%)',
                        borderRadius: 2,
                      }} 
                    />
                    {d.revenue > 0 && (
                      <span style={{ fontSize: 9, color: '#666', marginTop: 2 }}>¥{d.revenue.toFixed(0)}</span>
                    )}
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#999', marginTop: 4 }}>
                {revenueTrend.slice(-14).filter((_, i) => i % 2 === 0).map((d, i) => (
                  <span key={i}>{d.date.slice(5)}</span>
                ))}
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      {/* 流量趋势 */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={12}>
          <Card title="流量趋势">
            <div style={{ height: 250 }}>
              <div style={{ display: 'flex', alignItems: 'flex-end', height: 180, gap: 2 }}>
                {trafficTrend.slice(-14).map((d, i) => (
                  <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <div 
                      style={{ 
                        width: '100%', 
                        height: `${(d.total / maxTraffic) * 100}%`,
                        minHeight: d.total > 0 ? 4 : 0,
                        background: 'linear-gradient(180deg, #1890ff 0%, #40a9ff 100%)',
                        borderRadius: 2,
                      }} 
                    />
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#999', marginTop: 4 }}>
                {trafficTrend.slice(-14).filter((_, i) => i % 2 === 0).map((d, i) => (
                  <span key={i}>{d.date.slice(5)}</span>
                ))}
              </div>
            </div>
          </Card>
        </Col>
        
        <Col span={12}>
          <Card title="节点性能">
            <div style={{ height: 250 }}>
              {nodePerformance.map((node, i) => (
                <div key={i} style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  padding: '8px 0',
                  borderBottom: i < nodePerformance.length - 1 ? '1px solid #f0f0f0' : 'none'
                }}>
                  <GlobalOutlined style={{ color: '#1890ff', marginRight: 8 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500 }}>{node.nodeName}</div>
                    <div style={{ fontSize: 12, color: '#999' }}>{node.region}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ color: '#52c41a' }}>{node.onlineUsers} 在线</div>
                    <div style={{ fontSize: 12, color: '#999' }}>
                      {(node.totalTraffic / 1024 / 1024 / 1024).toFixed(2)} GB
                    </div>
                  </div>
                </div>
              ))}
              {nodePerformance.length === 0 && (
                <div style={{ textAlign: 'center', color: '#999', padding: 40 }}>
                  暂无节点数据
                </div>
              )}
            </div>
          </Card>
        </Col>
      </Row>

      {/* 套餐销售统计 */}
      <Card title="套餐销售统计">
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          {packageSales.map((pkg, i) => (
            <Card key={i} style={{ width: 200 }} size="small">
              <Statistic 
                title={pkg.packageName}
                value={pkg.count}
                suffix="次"
              />
              <div style={{ marginTop: 8, color: '#52c41a', fontSize: 14 }}>
                ¥{pkg.revenue.toFixed(2)}
              </div>
            </Card>
          ))}
          {packageSales.length === 0 && (
            <div style={{ textAlign: 'center', color: '#999', padding: 40, width: '100%' }}>
              暂无销售数据
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}