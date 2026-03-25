'use client';

import { useEffect, useState } from 'react';
import { Table, Card, Button, Tag, Space, message, Popconfirm } from 'antd';
import { api } from '@/lib/api';

export default function UsersContent() {
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  useEffect(() => {
    loadUsers();
  }, [page]);

  async function loadUsers() {
    try {
      setLoading(true);
      const data = await api.getUsers({ page, limit: 10 });
      setUsers(data.users || []);
      setTotal(data.total || 0);
    } catch (error: any) {
      message.error(error.message || '加载失败');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1 style={{ marginBottom: 24 }}>用户管理</h1>
      
      <Card>
        <Table
          dataSource={users}
          rowKey="id"
          loading={loading}
          columns={[
            { title: 'ID', dataIndex: 'id', key: 'id', width: 300, ellipsis: true },
            { title: '邮箱', dataIndex: 'email', key: 'email' },
            { title: '昵称', dataIndex: 'nickname', key: 'nickname' },
            { 
              title: '状态', 
              dataIndex: 'status', 
              key: 'status',
              render: (v) => {
                const colors: any = { active: 'green', suspended: 'orange', expired: 'red' };
                return <Tag color={colors[v]}>{v}</Tag>;
              }
            },
            { 
              title: '角色', 
              dataIndex: 'role', 
              key: 'role',
              render: (v) => <Tag color={v === 'admin' ? 'blue' : 'default'}>{v}</Tag>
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