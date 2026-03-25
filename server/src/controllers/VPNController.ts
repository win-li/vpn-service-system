import { Request, Response } from 'express';
import { VPNConfigGenerator } from '../services/VPNConfigGenerator';
import { NodeModel } from '../models/Node';
import { UserModel } from '../models/User';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export class VPNController {
  // 获取用户 VPN 配置
  static async getConfig(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      const { nodeId, protocol } = req.query;
      
      if (!userId) {
        return res.status(401).json({ success: false, message: '未登录' });
      }

      // 获取用户信息
      const user = await UserModel.findById(userId);
      if (!user) {
        return res.status(404).json({ success: false, message: '用户不存在' });
      }

      // 检查用户是否有有效套餐
      if (!user.package_id || (user.expire_at && new Date(user.expire_at) < new Date())) {
        return res.status(403).json({ success: false, message: '会员已过期' });
      }

      // 获取节点
      let node;
      if (nodeId) {
        node = await NodeModel.findById(nodeId as string);
      } else {
        // 自动选择最佳节点
        node = await NodeModel.getBestNode(protocol as string);
      }

      if (!node) {
        return res.status(404).json({ success: false, message: '没有可用节点' });
      }

      // 检查是否已有配置
      const existingConfig = await pool.query(
        'SELECT * FROM user_node_configs WHERE user_id = $1 AND node_id = $2 AND protocol = $3',
        [userId, node.id, protocol || node.protocol]
      );

      if (existingConfig.rows.length > 0) {
        // 返回已有配置
        return res.json({
          success: true,
          config: {
            protocol: existingConfig.rows[0].protocol,
            node: {
              name: node.name,
              host: node.host,
              port: node.port,
              region: node.region,
            },
            config: JSON.parse(existingConfig.rows[0].config),
          },
        });
      }

      // 生成新配置
      const config = VPNConfigGenerator.generateUserConfig(
        protocol as string || node.protocol,
        userId,
        node
      );

      // 保存配置
      await pool.query(
        `INSERT INTO user_node_configs (user_id, node_id, protocol, config)
         VALUES ($1, $2, $3, $4)`,
        [userId, node.id, config.protocol, JSON.stringify(config)]
      );

      res.json({
        success: true,
        config: {
          ...config,
          node: {
            name: node.name,
            host: node.host,
            port: node.port,
            region: node.region,
          },
        },
      });
    } catch (error) {
      console.error('获取 VPN 配置错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }

  // 获取所有可用节点
  static async getAvailableNodes(req: Request, res: Response) {
    try {
      const { protocol } = req.query;
      
      let nodes;
      if (protocol) {
        nodes = await NodeModel.findByProtocol(protocol as string);
      } else {
        nodes = await NodeModel.findActive();
      }

      // 移除敏感信息
      const safeNodes = nodes.map(node => ({
        id: node.id,
        name: node.name,
        region: node.region,
        country: node.country,
        protocol: node.protocol,
        load: node.load,
        online_users: node.online_users,
        tags: node.tags,
      }));

      res.json({ success: true, nodes: safeNodes });
    } catch (error) {
      console.error('获取节点列表错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }

  // 测试节点延迟
  static async testLatency(req: Request, res: Response) {
    try {
      const { nodeId } = req.params;
      
      const node = await NodeModel.findById(nodeId);
      if (!node) {
        return res.status(404).json({ success: false, message: '节点不存在' });
      }

      // 简单的 TCP 连接测试
      const start = Date.now();
      let latency = -1;
      
      try {
        const socket = await new Promise<null>((resolve, reject) => {
          const net = require('net');
          const s = new net.Socket();
          s.setTimeout(5000);
          s.connect(node.port, node.host, () => {
            s.destroy();
            resolve(null);
          });
          s.on('error', reject);
          s.on('timeout', () => {
            s.destroy();
            reject(new Error('timeout'));
          });
        });
        latency = Date.now() - start;
      } catch {
        latency = -1;
      }

      res.json({
        success: true,
        nodeId,
        latency,
        status: latency > 0 ? 'reachable' : 'unreachable',
      });
    } catch (error) {
      console.error('测试延迟错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }
}