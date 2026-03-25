import { Request, Response } from 'express';
import { NodeModel } from '../models/Node';

export class NodeController {
  // 获取所有节点
  static async list(req: Request, res: Response) {
    try {
      const { protocol, region, status } = req.query;
      
      let nodes;
      if (protocol) {
        nodes = await NodeModel.findByProtocol(protocol as string);
      } else if (region) {
        nodes = await NodeModel.findByRegion(region as string);
      } else {
        nodes = await NodeModel.findAll();
      }
      
      res.json({ success: true, nodes });
    } catch (error) {
      console.error('获取节点列表错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }

  // 获取单个节点
  static async get(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const node = await NodeModel.findById(id);
      
      if (!node) {
        return res.status(404).json({ success: false, message: '节点不存在' });
      }
      
      res.json({ success: true, node });
    } catch (error) {
      console.error('获取节点错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }

  // 创建节点
  static async create(req: Request, res: Response) {
    try {
      const { name, region, country, host, port, protocol, config, tags } = req.body;
      
      // 验证必填字段
      if (!name || !region || !host || !port || !protocol) {
        return res.status(400).json({ 
          success: false, 
          message: '缺少必填字段: name, region, host, port, protocol' 
        });
      }
      
      // 验证协议
      const validProtocols = ['wireguard', 'v2ray', 'shadowsocks', 'l2tp'];
      if (!validProtocols.includes(protocol)) {
        return res.status(400).json({ 
          success: false, 
          message: `协议必须是: ${validProtocols.join(', ')}` 
        });
      }
      
      const node = await NodeModel.create({
        name,
        region,
        country,
        host,
        port,
        protocol,
        config,
        tags,
      });
      
      res.status(201).json({ success: true, message: '节点创建成功', node });
    } catch (error) {
      console.error('创建节点错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }

  // 更新节点
  static async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const data = req.body;
      
      const node = await NodeModel.update(id, data);
      
      if (!node) {
        return res.status(404).json({ success: false, message: '节点不存在' });
      }
      
      res.json({ success: true, message: '节点更新成功', node });
    } catch (error) {
      console.error('更新节点错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }

  // 删除节点
  static async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const deleted = await NodeModel.delete(id);
      
      if (!deleted) {
        return res.status(404).json({ success: false, message: '节点不存在' });
      }
      
      res.json({ success: true, message: '节点删除成功' });
    } catch (error) {
      console.error('删除节点错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }

  // 获取最佳节点
  static async getBest(req: Request, res: Response) {
    try {
      const { protocol, region } = req.query;
      
      const node = await NodeModel.getBestNode(
        protocol as string,
        region as string
      );
      
      if (!node) {
        return res.status(404).json({ success: false, message: '没有可用节点' });
      }
      
      res.json({ success: true, node });
    } catch (error) {
      console.error('获取最佳节点错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }

  // 获取节点统计
  static async getStats(req: Request, res: Response) {
    try {
      const stats = await NodeModel.getStats();
      res.json({ success: true, stats });
    } catch (error) {
      console.error('获取节点统计错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }

  // 更新节点状态
  static async updateStatus(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      
      const validStatuses = ['active', 'maintenance', 'offline'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ 
          success: false, 
          message: `状态必须是: ${validStatuses.join(', ')}` 
        });
      }
      
      await NodeModel.updateStatus(id, status);
      res.json({ success: true, message: '状态更新成功' });
    } catch (error) {
      console.error('更新节点状态错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }
}