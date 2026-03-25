import { Pool } from 'pg';
import crypto from 'crypto';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minAmount?: number;
  maxUses?: number;
  usedCount: number;
  validFrom: Date;
  validTo: Date;
  status: 'active' | 'disabled' | 'expired';
  createdAt: Date;
}

export class CouponService {
  // 生成优惠券码
  static generateCouponCode(length: number = 8): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < length; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  // 创建优惠券
  static async createCoupon(data: {
    code?: string;
    type: 'percent' | 'fixed';
    value: number;
    minAmount?: number;
    maxUses?: number;
    validDays: number;
  }): Promise<Coupon> {
    const { 
      code = this.generateCouponCode(), 
      type, 
      value, 
      minAmount, 
      maxUses, 
      validDays 
    } = data;
    
    const result = await pool.query(
      `INSERT INTO coupons (code, type, value, min_amount, max_uses, valid_from, valid_to, status)
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW() + INTERVAL '1 day' * $6, 'active')
       RETURNING *`,
      [code, type, value, minAmount, maxUses, validDays]
    );
    
    return result.rows[0];
  }

  // 获取优惠券
  static async getCoupon(code: string): Promise<Coupon | null> {
    const result = await pool.query(
      'SELECT * FROM coupons WHERE code = $1',
      [code]
    );
    return result.rows[0] || null;
  }

  // 验证优惠券
  static async validateCoupon(
    code: string, 
    amount: number
  ): Promise<{ valid: boolean; coupon?: Coupon; reason?: string }> {
    const coupon = await this.getCoupon(code);
    
    if (!coupon) {
      return { valid: false, reason: '优惠券不存在' };
    }
    
    if (coupon.status !== 'active') {
      return { valid: false, reason: '优惠券已禁用' };
    }
    
    const now = new Date();
    if (now < coupon.validFrom) {
      return { valid: false, reason: '优惠券尚未生效' };
    }
    
    if (now > coupon.validTo) {
      return { valid: false, reason: '优惠券已过期' };
    }
    
    if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) {
      return { valid: false, reason: '优惠券已用完' };
    }
    
    if (coupon.minAmount && amount < coupon.minAmount) {
      return { 
        valid: false, 
        reason: `订单金额需满 ¥${coupon.minAmount} 才能使用` 
      };
    }
    
    return { valid: true, coupon };
  }

  // 计算折扣金额
  static calculateDiscount(coupon: Coupon, amount: number): number {
    if (coupon.type === 'percent') {
      return amount * (coupon.value / 100);
    } else {
      return Math.min(coupon.value, amount);
    }
  }

  // 使用优惠券
  static async useCoupon(code: string): Promise<void> {
    await pool.query(
      `UPDATE coupons 
       SET used_count = used_count + 1 
       WHERE code = $1`,
      [code]
    );
  }

  // 获取所有优惠券（管理员）
  static async listCoupons(options?: {
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ coupons: Coupon[]; total: number }> {
    const { status, page = 1, limit = 20 } = options || {};
    const offset = (page - 1) * limit;
    
    let query = 'SELECT * FROM coupons WHERE 1=1';
    let countQuery = 'SELECT COUNT(*) FROM coupons WHERE 1=1';
    const params: any[] = [];
    
    if (status) {
      params.push(status);
      query += ` AND status = $${params.length}`;
      countQuery += ` AND status = $${params.length}`;
    }
    
    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0].count);
    
    params.push(limit, offset);
    query += ` ORDER BY created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`;
    
    const result = await pool.query(query, params);
    
    return { coupons: result.rows, total };
  }

  // 禁用优惠券
  static async disableCoupon(id: string): Promise<void> {
    await pool.query(
      "UPDATE coupons SET status = 'disabled' WHERE id = $1",
      [id]
    );
  }

  // 删除优惠券
  static async deleteCoupon(id: string): Promise<void> {
    await pool.query('DELETE FROM coupons WHERE id = $1', [id]);
  }

  // 批量生成优惠券
  static async generateCoupons(count: number, data: {
    type: 'percent' | 'fixed';
    value: number;
    minAmount?: number;
    maxUses?: number;
    validDays: number;
  }): Promise<Coupon[]> {
    const coupons: Coupon[] = [];
    
    for (let i = 0; i < count; i++) {
      const coupon = await this.createCoupon(data);
      coupons.push(coupon);
    }
    
    return coupons;
  }
}