import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export interface Package {
  id: string;
  name: string;
  description?: string;
  price: number;
  original_price?: number;
  currency: string;
  traffic_limit: number;
  duration_days: number;
  device_limit: number;
  features: Record<string, any>;
  sort_order: number;
  status: 'active' | 'inactive';
  created_at: Date;
  updated_at: Date;
}

export interface Order {
  id: string;
  order_no: string;
  user_id: string;
  package_id: string;
  amount: number;
  original_amount?: number;
  payment_method?: 'wechat' | 'alipay' | 'usdt';
  payment_no?: string;
  paid_at?: Date;
  status: 'pending' | 'paid' | 'cancelled' | 'refunded';
  created_at: Date;
  updated_at: Date;
}

export class PackageModel {
  // 获取所有套餐
  static async findAll(): Promise<Package[]> {
    const result = await pool.query(
      "SELECT * FROM packages WHERE status = 'active' ORDER BY sort_order"
    );
    return result.rows;
  }

  // 获取单个套餐
  static async findById(id: string): Promise<Package | null> {
    const result = await pool.query(
      'SELECT * FROM packages WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  // 创建套餐（管理员）
  static async create(data: {
    name: string;
    description?: string;
    price: number;
    original_price?: number;
    traffic_limit: number;
    duration_days: number;
    device_limit?: number;
    features?: Record<string, any>;
  }): Promise<Package> {
    const { name, description, price, original_price, traffic_limit, duration_days, device_limit = 1, features = {} } = data;
    
    const result = await pool.query(
      `INSERT INTO packages (name, description, price, original_price, traffic_limit, duration_days, device_limit, features)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [name, description, price, original_price, traffic_limit, duration_days, device_limit, JSON.stringify(features)]
    );
    
    return result.rows[0];
  }

  // 更新套餐
  static async update(id: string, data: Partial<Package>): Promise<Package | null> {
    const fields = Object.keys(data);
    const values = Object.values(data);
    
    const setClause = fields.map((field, i) => `${field} = $${i + 2}`).join(', ');
    
    const result = await pool.query(
      `UPDATE packages SET ${setClause} WHERE id = $1 RETURNING *`,
      [id, ...values]
    );
    
    return result.rows[0] || null;
  }
}

export class OrderModel {
  // 生成订单号
  static generateOrderNo(): string {
    const date = new Date();
    const prefix = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `VPN${prefix}${random}`;
  }

  // 创建订单
  static async create(userId: string, packageId: string): Promise<Order> {
    // 获取套餐信息
    const pkg = await PackageModel.findById(packageId);
    if (!pkg) throw new Error('套餐不存在');
    
    const orderNo = this.generateOrderNo();
    
    const result = await pool.query(
      `INSERT INTO orders (order_no, user_id, package_id, amount, original_amount, status)
       VALUES ($1, $2, $3, $4, $5, 'pending')
       RETURNING *`,
      [orderNo, userId, packageId, pkg.price, pkg.original_price]
    );
    
    return result.rows[0];
  }

  // 获取用户订单
  static async findByUserId(userId: string): Promise<Order[]> {
    const result = await pool.query(
      'SELECT o.*, p.name as package_name FROM orders o JOIN packages p ON o.package_id = p.id WHERE o.user_id = $1 ORDER BY o.created_at DESC',
      [userId]
    );
    return result.rows;
  }

  // 获取订单详情
  static async findById(id: string): Promise<Order | null> {
    const result = await pool.query(
      'SELECT o.*, p.name as package_name FROM orders o JOIN packages p ON o.package_id = p.id WHERE o.id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  // 通过订单号获取
  static async findByOrderNo(orderNo: string): Promise<Order | null> {
    const result = await pool.query(
      'SELECT * FROM orders WHERE order_no = $1',
      [orderNo]
    );
    return result.rows[0] || null;
  }

  // 支付成功
  static async markPaid(orderNo: string, paymentMethod: string, paymentNo: string): Promise<Order | null> {
    const result = await pool.query(
      `UPDATE orders 
       SET status = 'paid', payment_method = $2, payment_no = $3, paid_at = NOW()
       WHERE order_no = $1
       RETURNING *`,
      [orderNo, paymentMethod, paymentNo]
    );
    
    const order = result.rows[0];
    
    if (order) {
      // 获取套餐信息，更新用户会员状态
      const pkgResult = await pool.query('SELECT * FROM packages WHERE id = $1', [order.package_id]);
      const pkg = pkgResult.rows[0];
      
      if (pkg) {
        await pool.query(
          `UPDATE users 
           SET package_id = $1, 
               expire_at = CASE 
                 WHEN expire_at > NOW() THEN expire_at + INTERVAL '1 day' * $2
                 ELSE NOW() + INTERVAL '1 day' * $2
               END,
               traffic_limit = traffic_limit + $3
           WHERE id = $4`,
          [pkg.id, pkg.duration_days, pkg.traffic_limit, order.user_id]
        );
      }
    }
    
    return order;
  }

  // 取消订单
  static async cancel(orderNo: string): Promise<Order | null> {
    const result = await pool.query(
      `UPDATE orders SET status = 'cancelled' WHERE order_no = $1 AND status = 'pending' RETURNING *`,
      [orderNo]
    );
    return result.rows[0] || null;
  }

  // 获取所有订单（管理员）
  static async list(options: { page?: number; limit?: number; status?: string }): Promise<{ orders: Order[]; total: number }> {
    const { page = 1, limit = 20, status } = options;
    const offset = (page - 1) * limit;
    
    let query = 'SELECT o.*, u.email as user_email, p.name as package_name FROM orders o JOIN users u ON o.user_id = u.id JOIN packages p ON o.package_id = p.id WHERE 1=1';
    let countQuery = 'SELECT COUNT(*) FROM orders WHERE 1=1';
    const params: any[] = [];
    
    if (status) {
      params.push(status);
      query += ` AND o.status = $${params.length}`;
      countQuery += ` AND status = $${params.length}`;
    }
    
    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0].count);
    
    params.push(limit, offset);
    query += ` ORDER BY o.created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`;
    
    const result = await pool.query(query, params);
    
    return { orders: result.rows, total };
  }
}

export default pool;