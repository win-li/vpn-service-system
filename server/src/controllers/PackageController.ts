import { Request, Response } from 'express';
import { PackageModel, OrderModel } from '../models/Package';

export class PackageController {
  // 获取套餐列表
  static async list(req: Request, res: Response) {
    try {
      const packages = await PackageModel.findAll();
      res.json({ success: true, packages });
    } catch (error) {
      console.error('获取套餐列表错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }

  // 获取单个套餐
  static async get(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const pkg = await PackageModel.findById(id);
      
      if (!pkg) {
        return res.status(404).json({ success: false, message: '套餐不存在' });
      }
      
      res.json({ success: true, package: pkg });
    } catch (error) {
      console.error('获取套餐错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }
}

export class OrderController {
  // 创建订单
  static async create(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      const { packageId } = req.body;
      
      if (!userId) {
        return res.status(401).json({ success: false, message: '未登录' });
      }
      
      if (!packageId) {
        return res.status(400).json({ success: false, message: '请选择套餐' });
      }
      
      const order = await OrderModel.create(userId, packageId);
      res.status(201).json({ success: true, message: '订单创建成功', order });
    } catch (error) {
      console.error('创建订单错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }

  // 获取我的订单
  static async getMyOrders(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      
      if (!userId) {
        return res.status(401).json({ success: false, message: '未登录' });
      }
      
      const orders = await OrderModel.findByUserId(userId);
      res.json({ success: true, orders });
    } catch (error) {
      console.error('获取订单列表错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }

  // 获取订单详情
  static async get(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const order = await OrderModel.findById(id);
      
      if (!order) {
        return res.status(404).json({ success: false, message: '订单不存在' });
      }
      
      res.json({ success: true, order });
    } catch (error) {
      console.error('获取订单错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }

  // 取消订单
  static async cancel(req: Request, res: Response) {
    try {
      const { orderNo } = req.params;
      const order = await OrderModel.cancel(orderNo);
      
      if (!order) {
        return res.status(400).json({ success: false, message: '订单无法取消' });
      }
      
      res.json({ success: true, message: '订单已取消' });
    } catch (error) {
      console.error('取消订单错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }

  // 支付回调（模拟）
  static async paymentCallback(req: Request, res: Response) {
    try {
      const { orderNo, paymentMethod, paymentNo } = req.body;
      
      const order = await OrderModel.markPaid(orderNo, paymentMethod, paymentNo);
      
      if (!order) {
        return res.status(400).json({ success: false, message: '订单不存在' });
      }
      
      res.json({ success: true, message: '支付成功', order });
    } catch (error) {
      console.error('支付回调错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }

  // 管理员：获取所有订单
  static async list(req: Request, res: Response) {
    try {
      const { page, limit, status } = req.query;
      
      const result = await OrderModel.list({
        page: page ? parseInt(page as string) : 1,
        limit: limit ? parseInt(limit as string) : 20,
        status: status as string,
      });
      
      res.json({ success: true, ...result });
    } catch (error) {
      console.error('获取订单列表错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }
}