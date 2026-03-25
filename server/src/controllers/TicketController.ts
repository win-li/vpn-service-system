import { Request, Response } from 'express';
import { TicketModel } from '../models/Ticket';

export class TicketController {
  // 用户创建工单
  static async create(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      const { title, content, category, priority } = req.body;
      
      if (!userId) {
        return res.status(401).json({ success: false, message: '未登录' });
      }
      
      if (!title || !content) {
        return res.status(400).json({ success: false, message: '请填写标题和内容' });
      }
      
      const ticket = await TicketModel.create({
        user_id: userId,
        title,
        content,
        category,
        priority,
      });
      
      res.status(201).json({ success: true, message: '工单创建成功', ticket });
    } catch (error) {
      console.error('创建工单错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }

  // 获取用户的工单
  static async getMyTickets(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      
      if (!userId) {
        return res.status(401).json({ success: false, message: '未登录' });
      }
      
      const tickets = await TicketModel.findByUserId(userId);
      res.json({ success: true, tickets });
    } catch (error) {
      console.error('获取工单错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }

  // 获取工单详情
  static async get(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const ticket = await TicketModel.list({ limit: 1 });
      
      res.json({ success: true, ticket: ticket.tickets[0] });
    } catch (error) {
      console.error('获取工单错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }

  // 添加回复
  static async addReply(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;
      const { content } = req.body;
      
      if (!userId) {
        return res.status(401).json({ success: false, message: '未登录' });
      }
      
      const reply = await TicketModel.addReply(id, userId, content, false);
      res.status(201).json({ success: true, reply });
    } catch (error) {
      console.error('添加回复错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }

  // 管理员：获取所有工单
  static async list(req: Request, res: Response) {
    try {
      const { page, limit, status } = req.query;
      
      const result = await TicketModel.list({
        page: page ? parseInt(page as string) : 1,
        limit: limit ? parseInt(limit as string) : 20,
        status: status as string,
      });
      
      res.json({ success: true, ...result });
    } catch (error) {
      console.error('获取工单列表错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }

  // 管理员：更新工单状态
  static async updateStatus(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { status, assignedTo } = req.body;
      
      const ticket = await TicketModel.updateStatus(id, status, assignedTo);
      
      if (!ticket) {
        return res.status(404).json({ success: false, message: '工单不存在' });
      }
      
      res.json({ success: true, message: '状态更新成功', ticket });
    } catch (error) {
      console.error('更新工单状态错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }

  // 管理员：添加回复
  static async adminReply(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;
      const { content } = req.body;
      
      if (!userId) {
        return res.status(401).json({ success: false, message: '未登录' });
      }
      
      const reply = await TicketModel.addReply(id, userId, content, true);
      
      // 自动将工单状态改为处理中
      await TicketModel.updateStatus(id, 'processing');
      
      res.status(201).json({ success: true, reply });
    } catch (error) {
      console.error('添加回复错误:', error);
      res.status(500).json({ success: false, message: '服务器错误' });
    }
  }
}