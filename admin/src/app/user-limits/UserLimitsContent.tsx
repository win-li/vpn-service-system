'use client';

import { useEffect, useState } from 'react';
import { Table, Card, Button, Tag, Space, message, Modal, Form, InputNumber, Popconfirm } from 'antd';
import { SettingOutlined } from '@ant-design/icons';
import { api } from '@/lib/api';

export default function UserLimitsContent() {
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    loadUsers();
  }, []);

  async function loadUsers() {
    try {
      setLoading(true);
      const data = await api.getUsers({ page: 1, limit: 100 });
      setUsers(data.users || []);
    } catch (error: any) {
      message.error(error.message || '加载失败');
    } finally {
      setLoading(false);
    }
  }

  function openModal(user: any) {
    setCurrentUser(user);
    form.setFieldsValue({
      maxSpeed: user.max_speed || 0,
      maxDevices: user.max_devices || 1,
    });
    setModalVisible(true);
  }

  async function handleSave(values: any) {
    try {
      await api.setUserLimit(currentUser.id, values);
      message.success('设置成功');
      setModalVisible(false);
      loadUsers();
    } catch (error: any) {
      message.error(error.message || '设置失败');
    }
  }

  return (
    <div>
      <h1 style={{ marginBottom: 24 }}>用户限速 & 设备限制</h1>
      
      <Card>
        <Table
          dataSource={users}
          rowKey="id"
          loading={loading}
          columns={[
            { title: '邮箱', dataIndex: 'email', key: 'email' },
            { title: '昵称', dataIndex: 'nickname', key: 'nickname' },
            { 
              title: '速度限制', 
              key: 'speed',
              render: (_, record: any) => record.max_speed ? `${record.max_speed} Mbps` : '无限制'
            },
            { 
              title: '设备限制', 
              key: 'devices',
              render: (_, record: any) => record.max_devices ? `${record.max_devices} 个` : '无限制'
            },
            { 
              title: '当前在线', 
              key: 'online',
              render: () => <Tag color="blue">0 设备</Tag>
            },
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
              title: '操作',
              key: 'action',
              render: (_, record: any) => (
                <Button size="small" icon={<SettingOutlined />} onClick={() => openModal(record)}>
                  设置
                </Button>
              )
            }
          ]}
        />
      </Card>

      <Modal
        title={`设置限制 - ${currentUser?.email}`}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={() => form.submit()}
      >
        <Form form={form} onFinish={handleSave} layout="vertical">
          <Form.Item name="maxSpeed" label="最大速度 (Mbps)" extra="0 表示无限制">
            <InputNumber min={0} max={1000} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="maxDevices" label="最大设备数" extra="同时在线设备数量限制">
            <InputNumber min={1} max={10} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}