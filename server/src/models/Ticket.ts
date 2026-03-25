import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export interface Ticket {
  id: string;
  user_id: string;
  title: string;
  content: string;
  category?: string;
  status: 'open' | 'processing' | 'closed';
  priority: 'low' | 'normal' | 'high';
  assigned_to?: string;
  created_at: Date;
  updated_at: Date;
  closed_at?: Date;
}

export interface TicketReply {
  id: string;
  ticket_id: string;
  user_id: string;
  content: string;
  is_staff: boolean;
  created_at: Date;
}

export class TicketModel {
  // 创建工单
  static async create(data: {
    user_id: string;
    title: string;
    content: string;
    category?: string;
    priority?: 'low' | 'normal' | 'high';
  }): Promise<Ticket> {
    const { user_id, title, content, category, priority = 'normal' } = data;
    
    const result = await pool.query(
      `INSERT INTO tickets (user_id, title, content, category, priority)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [user_id, title, content, category, priority]
    );
    
    return result.rows[0];
  }

  // 获取用户的工单
  static async findByUserId(userId: string): Promise<Ticket[]> {
    const result = await pool.query(
      'SELECT * FROM tickets WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );
    return result.rows;
  }

  // 获取所有工单（管理员）
  static async list(options: {
    page?: number;
    limit?: number;
    status?: string;
  }): Promise<{ tickets: Ticket[]; total: number }> {
    const { page = 1, limit = 20, status } = options;
    const offset = (page - 1) * limit;
    
    let query = 'SELECT t.*, u.email as user_email FROM tickets t JOIN users u ON t.user_id = u.id WHERE 1=1';
    let countQuery = 'SELECT COUNT(*) FROM tickets WHERE 1=1';
    const params: any[] = [];
    
    if (status) {
      params.push(status);
      query += ` AND t.status = $${params.length}`;
      countQuery += ` AND status = $${params.length}`;
    }
    
    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0].count);
    
    params.push(limit, offset);
    query += ` ORDER BY t.created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`;
    
    const result = await pool.query(query, params);
    
    return { tickets: result.rows, total };
  }

  // 更新工单状态
  static async updateStatus(id: string, status: string, assignedTo?: string): Promise<Ticket | null> {
    const result = await pool.query(
      `UPDATE tickets SET status = $2, assigned_to = $3, closed_at = CASE WHEN $2 = 'closed' THEN NOW() ELSE closed_at END WHERE id = $1 RETURNING *`,
      [id, status, assignedTo]
    );
    return result.rows[0] || null;
  }

  // 添加回复
  static async addReply(ticketId: string, userId: string, content: string, isStaff: boolean): Promise<TicketReply> {
    const result = await pool.query(
      `INSERT INTO ticket_replies (ticket_id, user_id, content, is_staff)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [ticketId, userId, content, isStaff]
    );
    return result.rows[0];
  }

  // 获取工单回复
  static async getReplies(ticketId: string): Promise<TicketReply[]> {
    const result = await pool.query(
      'SELECT r.*, u.email as user_email FROM ticket_replies r JOIN users u ON r.user_id = u.id WHERE r.ticket_id = $1 ORDER BY r.created_at',
      [ticketId]
    );
    return result.rows;
  }
}

// 推广返佣
export class ReferralModel {
  // 生成邀请码（用户注册时已生成）
  static async getInviteCode(userId: string): Promise<string | null> {
    const result = await pool.query(
      'SELECT invite_code FROM users WHERE id = $1',
      [userId]
    );
    return result.rows[0]?.invite_code || null;
  }

  // 通过邀请码获取邀请人
  static async getInviter(inviteCode: string): Promise<string | null> {
    const result = await pool.query(
      'SELECT id FROM users WHERE invite_code = $1',
      [inviteCode]
    );
    return result.rows[0]?.id || null;
  }

  // 获取邀请统计
  static async getStats(userId: string): Promise<{
    inviteCount: number;
    commissionBalance: number;
    totalCommission: number;
  }> {
    const result = await pool.query(
      `SELECT 
        COUNT(*) as invite_count,
        commission_balance,
        (SELECT COALESCE(SUM(amount), 0) FROM commissions WHERE referrer_id = $1) as total_commission
       FROM users WHERE id = $1`,
      [userId]
    );
    
    const row = result.rows[0];
    return {
      inviteCount: parseInt(row.invite_count),
      commissionBalance: row.commission_balance,
      totalCommission: parseFloat(row.total_commission),
    };
  }

  // 计算佣金（订单支付成功时调用）
  static async calculateCommission(userId: string, orderAmount: number): Promise<number> {
    // 获取佣金比例
    const configResult = await pool.query(
      "SELECT value FROM system_configs WHERE key = 'commission_rate'"
    );
    const rate = parseFloat(configResult.rows[0]?.value || '0.1');
    
    return orderAmount * rate;
  }

  // 添加佣金
  static async addCommission(userId: string, amount: number): Promise<void> {
    await pool.query(
      'UPDATE users SET commission_balance = commission_balance + $2 WHERE id = $1',
      [userId, amount]
    );
    
    // 记录佣金日志
    await pool.query(
      `INSERT INTO commissions (referrer_id, amount, created_at)
       VALUES ($1, $2, NOW())`,
      [userId, amount]
    );
  }

  // 提现
  static async withdraw(userId: string, amount: number): Promise<boolean> {
    const result = await pool.query(
      'UPDATE users SET commission_balance = commission_balance - $2 WHERE id = $1 AND commission_balance >= $2',
      [userId, amount]
    );
    
    return result.rowCount > 0;
  }
}

export default pool;