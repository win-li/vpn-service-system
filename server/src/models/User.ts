import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export interface User {
  id: string;
  email: string;
  phone?: string;
  password_hash: string;
  nickname?: string;
  avatar?: string;
  package_id?: string;
  expire_at?: Date;
  traffic_used: number;
  traffic_limit: number;
  invite_code?: string;
  invited_by?: string;
  commission_balance: number;
  status: 'active' | 'suspended' | 'expired';
  role: 'user' | 'admin';
  created_at: Date;
  updated_at: Date;
  last_login_at?: Date;
}

export interface CreateUserInput {
  email: string;
  password: string;
  phone?: string;
  nickname?: string;
  invite_code?: string;
}

export class UserModel {
  // 创建用户
  static async create(data: CreateUserInput): Promise<User> {
    const { email, password, phone, nickname, invite_code } = data;
    
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, phone, nickname, invite_code)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [email, password, phone, nickname, invite_code]
    );
    
    return result.rows[0];
  }

  // 通过邮箱查找
  static async findByEmail(email: string): Promise<User | null> {
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    return result.rows[0] || null;
  }

  // 通过ID查找
  static async findById(id: string): Promise<User | null> {
    const result = await pool.query(
      'SELECT * FROM users WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  // 通过手机号查找
  static async findByPhone(phone: string): Promise<User | null> {
    const result = await pool.query(
      'SELECT * FROM users WHERE phone = $1',
      [phone]
    );
    return result.rows[0] || null;
  }

  // 更新用户
  static async update(id: string, data: Partial<User>): Promise<User | null> {
    const fields = Object.keys(data);
    const values = Object.values(data);
    
    const setClause = fields.map((field, i) => `${field} = $${i + 2}`).join(', ');
    
    const result = await pool.query(
      `UPDATE users SET ${setClause} WHERE id = $1 RETURNING *`,
      [id, ...values]
    );
    
    return result.rows[0] || null;
  }

  // 更新最后登录时间
  static async updateLastLogin(id: string): Promise<void> {
    await pool.query(
      'UPDATE users SET last_login_at = NOW() WHERE id = $1',
      [id]
    );
  }

  // 更新流量
  static async updateTraffic(id: string, bytes: number): Promise<void> {
    await pool.query(
      'UPDATE users SET traffic_used = traffic_used + $2 WHERE id = $1',
      [id, bytes]
    );
  }

  // 检查用户是否存在
  static async exists(email: string): Promise<boolean> {
    const result = await pool.query(
      'SELECT 1 FROM users WHERE email = $1',
      [email]
    );
    return result.rowCount > 0;
  }

  // 获取用户列表（管理后台用）
  static async list(options: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
  }): Promise<{ users: User[]; total: number }> {
    const { page = 1, limit = 20, status, search } = options;
    const offset = (page - 1) * limit;
    
    let query = 'SELECT * FROM users WHERE 1=1';
    let countQuery = 'SELECT COUNT(*) FROM users WHERE 1=1';
    const params: any[] = [];
    
    if (status) {
      params.push(status);
      query += ` AND status = $${params.length}`;
      countQuery += ` AND status = $${params.length}`;
    }
    
    if (search) {
      params.push(`%${search}%`);
      query += ` AND (email LIKE $${params.length} OR nickname LIKE $${params.length})`;
      countQuery += ` AND (email LIKE $${params.length} OR nickname LIKE $${params.length})`;
    }
    
    // 获取总数
    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0].count);
    
    // 分页
    params.push(limit, offset);
    query += ` ORDER BY created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`;
    
    const result = await pool.query(query, params);
    
    return { users: result.rows, total };
  }
}

export default pool;