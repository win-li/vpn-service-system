'use client';

import { useEffect, useState } from 'react';
import { Table, Card, Tag, Space, message, Modal, Form, Input, Select, Popconfirm, Button } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { api } from '@/lib/api';

const protocols = [
  { label: 'WireGuard', value: 'wireguard' },
  { label: 'V2Ray', value: 'v2ray' },
  { label: 'Shadowsocks', value: 'shadowsocks' },
  { label: 'L2TP', value: 'l2tp' },
];

const regions = [
  { label: '中国', value: 'cn' },
  { label: '香港', value: 'hk' },
  { label: '日本', value: 'jp' },
  { label: '美国', value: 'us' },
  { label: '新加坡', value: 'sg' },
  { label: '韩国', value: 'kr' },
];

export default function NodesContent() {
  const [loading, setLoading] = useState(false);
  const [nodes, setNodes] = useState<any[]>([]);

  useEffect(() => {
    loadNodes();
  }, []);

  async function loadNodes() {
    try {
      setLoading(true);
      const data = await api.getNodes();
      setNodes(data.nodes || []);
    } catch (error: any) {
      message.error(error.message || '加载失败');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1 style={{ marginBottom: 24 }}>节点管理</h1>
      
      <Card>
        <Table
          dataSource={nodes}
          rowKey="id"
          loading={loading}
          columns={[
            { title: '名称', dataIndex: 'name', key: 'name' },
            { title: '地区', dataIndex: 'region', key: 'region' },
            { title: '地址', dataIndex: 'host', key: 'host' },
            { title: '端口', dataIndex: 'port', key: 'port' },
            { title: '协议', dataIndex: 'protocol', key: 'protocol' },
            { 
              title: '状态', 
              dataIndex: 'status', 
              key: 'status',
              render: (v) => {
                const colors: any = { active: 'green', maintenance: 'orange', offline: 'red' };
                return <Tag color={colors[v]}>{v}</Tag>;
              }
            },
            { title: '负载', dataIndex: 'load', key: 'load', render: (v) => `${v}%` },
            { title: '在线用户', dataIndex: 'online_users', key: 'online_users' },
          ]}
        />
      </Card>
    </div>
  );
}