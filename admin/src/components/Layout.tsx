'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Layout, Menu, Button, message } from 'antd';
import { 
  DashboardOutlined, 
  UserOutlined, 
  GlobalOutlined, 
  ShoppingCartOutlined,
  LogoutOutlined,
  GiftOutlined,
  SafetyOutlined,
  FileTextOutlined,
  WalletOutlined,
  SettingOutlined,
  BarChartOutlined
} from '@ant-design/icons';
import { api } from '@/lib/api';

const { Header, Sider, Content } = Layout;

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  async function checkAuth() {
    const token = api.getToken();
    if (!token) {
      router.push('/login');
      return;
    }
    
    try {
      await api.getMe();
      setLoading(false);
    } catch {
      router.push('/login');
    }
  }

  function handleLogout() {
    api.clearToken();
    router.push('/login');
  }

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>加载中...</div>;
  }

  const menuItems = [
    { key: '/dashboard', icon: <DashboardOutlined />, label: '仪表盘' },
    { key: '/analytics', icon: <BarChartOutlined />, label: '数据分析' },
    { key: '/users', icon: <UserOutlined />, label: '用户管理' },
    { key: '/user-limits', icon: <SettingOutlined />, label: '限速设置' },
    { key: '/nodes', icon: <GlobalOutlined />, label: '节点管理' },
    { key: '/orders', icon: <ShoppingCartOutlined />, label: '订单管理' },
    { key: '/recharges', icon: <WalletOutlined />, label: '充值记录' },
    { key: '/coupons', icon: <GiftOutlined />, label: '优惠券' },
    { key: '/audit-logs', icon: <SafetyOutlined />, label: '操作日志' },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider width={200} style={{ background: '#fff' }}>
        <div style={{ height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', borderBottom: '1px solid #f0f0f0' }}>
          <h2 style={{ margin: 0 }}>🔐 VPN</h2>
        </div>
        <Menu
          mode="inline"
          selectedKeys={[pathname]}
          items={menuItems}
          onClick={({ key }) => router.push(key)}
          style={{ borderRight: 0 }}
        />
      </Sider>
      <Layout>
        <Header style={{ 
          padding: '0 24px', 
          background: '#fff', 
          display: 'flex', 
          justifyContent: 'flex-end',
          alignItems: 'center'
        }}>
          <Button icon={<LogoutOutlined />} onClick={handleLogout}>
            退出登录
          </Button>
        </Header>
        <Content style={{ margin: 24, padding: 24, background: '#fff', borderRadius: 8 }}>
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}