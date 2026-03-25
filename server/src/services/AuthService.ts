import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserModel, User } from '../models/User';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '30d';

export interface AuthResult {
  success: boolean;
  message: string;
  user?: Omit<User, 'password_hash'>;
  token?: string;
  refreshToken?: string;
}

export interface RegisterInput {
  email: string;
  password: string;
  phone?: string;
  nickname?: string;
  inviteCode?: string;
}

export class AuthService {
  // 密码加密
  static async hashPassword(password: string): Promise<string> {
    const salt = await bcrypt.genSalt(12);
    return bcrypt.hash(password, salt);
  }

  // 密码验证
  static async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  // 生成 JWT
  static generateToken(user: User): string {
    const payload = {
      id: user.id,
      email: user.email,
      role: user.role,
    };
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  }

  // 生成刷新 Token
  static generateRefreshToken(user: User): string {
    const payload = {
      id: user.id,
      type: 'refresh',
    };
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_REFRESH_EXPIRES_IN });
  }

  // 验证 Token
  static verifyToken(token: string): { id: string; email: string; role: string } | null {
    try {
      return jwt.verify(token, JWT_SECRET) as any;
    } catch {
      return null;
    }
  }

  // 生成邀请码
  static generateInviteCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  // 用户注册
  static async register(input: RegisterInput): Promise<AuthResult> {
    const { email, password, phone, nickname, inviteCode } = input;

    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return { success: false, message: '邮箱格式不正确' };
    }

    // 验证密码长度
    if (password.length < 6) {
      return { success: false, message: '密码至少6位' };
    }

    // 检查邮箱是否已存在
    const exists = await UserModel.exists(email);
    if (exists) {
      return { success: false, message: '该邮箱已注册' };
    }

    // 加密密码
    const passwordHash = await this.hashPassword(password);

    // 生成邀请码
    const myInviteCode = this.generateInviteCode();

    // 创建用户
    const user = await UserModel.create({
      email,
      password: passwordHash,
      phone,
      nickname: nickname || email.split('@')[0],
      invite_code: myInviteCode,
    });

    // 生成 Token
    const token = this.generateToken(user);
    const refreshToken = this.generateRefreshToken(user);

    // 移除密码字段
    const { password_hash, ...userWithoutPassword } = user;

    return {
      success: true,
      message: '注册成功',
      user: userWithoutPassword,
      token,
      refreshToken,
    };
  }

  // 用户登录
  static async login(email: string, password: string): Promise<AuthResult> {
    // 查找用户
    const user = await UserModel.findByEmail(email);
    if (!user) {
      return { success: false, message: '用户不存在' };
    }

    // 检查用户状态
    if (user.status === 'suspended') {
      return { success: false, message: '账号已被暂停' };
    }

    // 验证密码
    const validPassword = await this.verifyPassword(password, user.password_hash);
    if (!validPassword) {
      return { success: false, message: '密码错误' };
    }

    // 更新最后登录时间
    await UserModel.updateLastLogin(user.id);

    // 生成 Token
    const token = this.generateToken(user);
    const refreshToken = this.generateRefreshToken(user);

    // 移除密码字段
    const { password_hash, ...userWithoutPassword } = user;

    return {
      success: true,
      message: '登录成功',
      user: userWithoutPassword,
      token,
      refreshToken,
    };
  }

  // 刷新 Token
  static async refreshToken(refreshToken: string): Promise<AuthResult> {
    const payload = this.verifyToken(refreshToken);
    if (!payload || (payload as any).type !== 'refresh') {
      return { success: false, message: '无效的刷新令牌' };
    }

    const user = await UserModel.findById(payload.id);
    if (!user) {
      return { success: false, message: '用户不存在' };
    }

    const newToken = this.generateToken(user);
    const newRefreshToken = this.generateRefreshToken(user);

    const { password_hash, ...userWithoutPassword } = user;

    return {
      success: true,
      message: '刷新成功',
      user: userWithoutPassword,
      token: newToken,
      refreshToken: newRefreshToken,
    };
  }

  // 获取当前用户
  static async getCurrentUser(userId: string): Promise<Omit<User, 'password_hash'> | null> {
    const user = await UserModel.findById(userId);
    if (!user) return null;
    
    const { password_hash, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }
}