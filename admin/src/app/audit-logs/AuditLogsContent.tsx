'use client';

import { useEffect, useState } from 'react';
import { Table, Card, Tag, message, DatePicker, Select } from 'antd';
import { api } from '@/lib/api';

const { RangePicker } = DatePicker;

export default function AuditLogsContent() {
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  useEffect(() => {
    loadLogs();
  }, [page]);

  async function loadLogs() {
    try {
      setLoading(true);
      const data = await api.getAuditLogs({ page, limit: 20 });
      setLogs(data.logs || []);
      setTotal(data.total || 0);
    } catch (error: any) {
      message.error(error.message || '加载失败');
    } finally {
      setLoading(false);
    }
  }

  const actionColors: any = {
    login: 'blue',
    logout: 'default',
    register: 'green',
    create_order: 'cyan',
    pay_order: 'green',
    cancel_order: 'red',
    create_node: 'purple',
    delete_node: 'red',
    update_node: 'orange',
    create_user: 'green',
    delete_user: 'red',
    update_user: 'orange',
    create_coupon: 'green',
    use_coupon: 'cyan',
  };

  return (
    <div>
      <h1 style={{ marginBottom: 24 }}>操作日志</h1>
      
      <Card>
        <Table
          dataSource={logs}
          rowKey="id"
          loading={loading}
          columns={[
            { 
              title: '时间', 
              dataIndex: 'created_at', 
              key: 'created_at',
              render: (v) => new Date(v).toLocaleString('zh-CN')
            },
            { 
              title: '用户', 
              dataIndex: 'user_email', 
              key: 'user_email',
              render: (v) => v || '系统'
            },
            { 
              title: '操作类型', 
              dataIndex: 'action', 
              key: 'action',
              render: (v) => <Tag color={actionColors[v] || 'default'}>{v}</Tag>
            },
            { 
              title: '描述', 
              dataIndex: 'description', 
              key: 'description' 
            },
            { 
              title: 'IP地址', 
              dataIndex: 'ip_address', 
              key: 'ip_address',
              render: (v) => v || '-'
            },
            { 
              title: '详细信息', 
              dataIndex: 'details', 
              key: 'details',
              render: (v) => v ? (
                <span style={{ color: '#666', fontSize: 12 }}>
                  {JSON.stringify(v).substring(0, 50)}...
                </span>
              ) : '-'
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