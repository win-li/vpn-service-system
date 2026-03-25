// 数据对比分析服务 - 时间段对比
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export interface ComparisonResult {
  current: any;
  previous: any;
  change: number;
  changePercent: number;
  trend: 'up' | 'down' | 'stable';
}

export interface TimeRange {
  start: Date;
  end: Date;
}

export class ComparisonService {
  // 对比用户增长
  static async compareUserGrowth(
    current: TimeRange,
    previous: TimeRange
  ): Promise<ComparisonResult> {
    const [currentData, previousData] = await Promise.all([
      this.getUserCount(current),
      this.getUserCount(previous),
    ]);

    return this.calculateComparison(currentData, previousData);
  }

  // 对比收入
  static async compareRevenue(
    current: TimeRange,
    previous: TimeRange
  ): Promise<ComparisonResult> {
    const [currentData, previousData] = await Promise.all([
      this.getRevenue(current),
      this.getRevenue(previous),
    ]);

    return this.calculateComparison(currentData, previousData);
  }

  // 对比流量
  static async compareTraffic(
    current: TimeRange,
    previous: TimeRange
  ): Promise<ComparisonResult> {
    const [currentData, previousData] = await Promise.all([
      this.getTraffic(current),
      this.getTraffic(previous),
    ]);

    return this.calculateComparison(currentData, previousData);
  }

  // 对比订单
  static async compareOrders(
    current: TimeRange,
    previous: TimeRange
  ): Promise<ComparisonResult> {
    const [currentData, previousData] = await Promise.all([
      this.getOrderCount(current),
      this.getOrderCount(previous),
    ]);

    return this.calculateComparison(currentData, previousData);
  }

  // 综合对比分析
  static async getFullComparison(
    current: TimeRange,
    previous: TimeRange
  ): Promise<{
    users: ComparisonResult;
    revenue: ComparisonResult;
    traffic: ComparisonResult;
    orders: ComparisonResult;
  }> {
    const [users, revenue, traffic, orders] = await Promise.all([
      this.compareUserGrowth(current, previous),
      this.compareRevenue(current, previous),
      this.compareTraffic(current, previous),
      this.compareOrders(current, previous),
    ]);

    return { users, revenue, traffic, orders };
  }

  // 环比分析（与上一周期对比）
  static async getPeriodComparison(
    period: 'day' | 'week' | 'month' | 'year'
  ): Promise<{
    current: TimeRange;
    previous: TimeRange;
    comparison: any;
  }> {
    const now = new Date();
    let current: TimeRange;
    let previous: TimeRange;

    switch (period) {
      case 'day':
        current = {
          start: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
          end: now,
        };
        previous = {
          start: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1),
          end: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
        };
        break;
      case 'week':
        current = {
          start: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
          end: now,
        };
        previous = {
          start: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000),
          end: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
        };
        break;
      case 'month':
        current = {
          start: new Date(now.getFullYear(), now.getMonth(), 1),
          end: now,
        };
        previous = {
          start: new Date(now.getFullYear(), now.getMonth() - 1, 1),
          end: new Date(now.getFullYear(), now.getMonth(), 0),
        };
        break;
      case 'year':
        current = {
          start: new Date(now.getFullYear(), 0, 1),
          end: now,
        };
        previous = {
          start: new Date(now.getFullYear() - 1, 0, 1),
          end: new Date(now.getFullYear() - 1, 11, 31),
        };
        break;
    }

    const comparison = await this.getFullComparison(current, previous);

    return { current, previous, comparison };
  }

  // 同比分析（与去年同期对比）
  static async getYearOverYearComparison(): Promise<{
    current: TimeRange;
    previous: TimeRange;
    comparison: any;
  }> {
    const now = new Date();
    const current: TimeRange = {
      start: new Date(now.getFullYear(), 0, 1),
      end: now,
    };
    const previous: TimeRange = {
      start: new Date(now.getFullYear() - 1, 0, 1),
      end: new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()),
    };

    const comparison = await this.getFullComparison(current, previous);

    return { current, previous, comparison };
  }

  // 私有方法
  private static async getUserCount(range: TimeRange): Promise<number> {
    const result = await pool.query(
      'SELECT COUNT(*) as count FROM users WHERE created_at BETWEEN $1 AND $2',
      [range.start, range.end]
    );
    return parseInt(result.rows[0].count);
  }

  private static async getRevenue(range: TimeRange): Promise<number> {
    const result = await pool.query(
      'SELECT COALESCE(SUM(amount), 0) as total FROM orders WHERE status = $1 AND paid_at BETWEEN $2 AND $3',
      ['paid', range.start, range.end]
    );
    return parseFloat(result.rows[0].total);
  }

  private static async getTraffic(range: TimeRange): Promise<number> {
    const result = await pool.query(
      'SELECT COALESCE(SUM(traffic_up + traffic_down), 0) as total FROM traffic_logs WHERE created_at BETWEEN $1 AND $2',
      [range.start, range.end]
    );
    return parseInt(result.rows[0].total);
  }

  private static async getOrderCount(range: TimeRange): Promise<number> {
    const result = await pool.query(
      'SELECT COUNT(*) as count FROM orders WHERE created_at BETWEEN $1 AND $2',
      [range.start, range.end]
    );
    return parseInt(result.rows[0].count);
  }

  private static calculateComparison(
    current: number,
    previous: number
  ): ComparisonResult {
    const change = current - previous;
    const changePercent = previous > 0 ? (change / previous) * 100 : 0;
    const trend = change > 0 ? 'up' : change < 0 ? 'down' : 'stable';

    return {
      current,
      previous,
      change,
      changePercent: Math.round(changePercent * 100) / 100,
      trend,
    };
  }
}