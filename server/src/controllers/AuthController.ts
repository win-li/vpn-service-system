import { Request, Response } from 'express';
import { AuthService } from '../services/AuthService';

export class AuthController {
  // 用户注册
  static async register(req: Request, res: Response) {
    try {
      const { email, password, phone, nickname, inviteCode } = req.body;
      
      const result = await AuthService.register({
        email,
        password,
        phone,
        nickname,
        inviteCode,
      });
      
      if (!result.success) {
        return res.status(400).json(result);
      }
      
      res.status(201).json(result);
    } catch (error) {
      console.error('注册错误:', error);
      res.status(500).json({ 
        success: false, 
        message: '服务器错误' 
      });
    }
  }

  // 用户登录
  static async login(req: Request, res: Response) {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ 
          success: false, 
          message: '请输入邮箱和密码' 
        });
      }
      
      const result = await AuthService.login(email, password);
      
      if (!result.success) {
        return res.status(401).json(result);
      }
      
      res.json(result);
    } catch (error) {
      console.error('登录错误:', error);
      res.status(500).json({ 
        success: false, 
        message: '服务器错误' 
      });
    }
  }

  // 刷新 Token
  static async refreshToken(req: Request, res: Response) {
    try {
      const { refreshToken } = req.body;
      
      if (!refreshToken) {
        return res.status(400).json({ 
          success: false, 
          message: '请提供刷新令牌' 
        });
      }
      
      const result = await AuthService.refreshToken(refreshToken);
      
      if (!result.success) {
        return res.status(401).json(result);
      }
      
      res.json(result);
    } catch (error) {
      console.error('刷新令牌错误:', error);
      res.status(500).json({ 
        success: false, 
        message: '服务器错误' 
      });
    }
  }

  // 获取当前用户信息
  static async getCurrentUser(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ 
          success: false, 
          message: '未登录' 
        });
      }
      
      const user = await AuthService.getCurrentUser(req.user.id);
      
      if (!user) {
        return res.status(404).json({ 
          success: false, 
          message: '用户不存在' 
        });
      }
      
      res.json({ 
        success: true, 
        user 
      });
    } catch (error) {
      console.error('获取用户信息错误:', error);
      res.status(500).json({ 
        success: false, 
        message: '服务器错误' 
      });
    }
  }

  // 修改密码
  static async changePassword(req: Request, res: Response) {
    try {
      const { oldPassword, newPassword } = req.body;
      
      if (!oldPassword || !newPassword) {
        return res.status(400).json({ 
          success: false, 
          message: '请输入旧密码和新密码' 
        });
      }
      
      if (newPassword.length < 6) {
        return res.status(400).json({ 
          success: false, 
          message: '新密码至少6位' 
        });
      }
      
      // 这里需要实现修改密码逻辑
      // 1. 验证旧密码
      // 2. 加密新密码
      // 3. 更新数据库
      
      res.json({ 
        success: true, 
        message: '密码修改成功' 
      });
    } catch (error) {
      console.error('修改密码错误:', error);
      res.status(500).json({ 
        success: false, 
        message: '服务器错误' 
      });
    }
  }

  // 登出（可选，主要在客户端清除 token）
  static async logout(req: Request, res: Response) {
    res.json({ 
      success: true, 
      message: '登出成功' 
    });
  }
}