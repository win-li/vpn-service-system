import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export interface AnalyticsData {
  // 用户统计
  totalUsers: number;
  activeUsers: number;
  newUsersToday: number;
  newUsersThisWeek: number;
  newUsersThisMonth: number;
  
  // 收入统计
  totalRevenue: number;
  todayRevenue: number;
  weekRevenue: number;
  monthRevenue: number;
  
  // 流量统计
  totalTraffic: number;
  todayTraffic: number;
  weekTraffic: number;
  monthTraffic: number;
  
  // 订单统计
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  
  // 节点统计
  totalNodes: number;
  activeNodes: number;
  totalOnlineUsers: number;
}

export interface ChartData {
  date: string;
  value: number;
}

export interface UserGrowthData {
  date: string;
  newUsers: number;
  totalUsers: number;
}

export interface RevenueData {
  date: string;
  revenue: number;
  orders: number;
}

export interface TrafficData {
  date: string;
  upload: number;
  download: number;
  total: number;
}

export interface NodePerformance {
  nodeId: string;
  nodeName: string;
  region: string;
  onlineUsers: number;
  totalTraffic: number;
  avgSpeed: number;
  uptime: number;
}

export class AnalyticsService {
  // 获取总体统计数据
  static async getOverview(): Promise<AnalyticsData> {
    // 用户统计
    const userStats = await pool.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'active') as active,
        COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE) as new_today,
        COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '7 days') as new_week,
        COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '30 days') as new_month
      FROM users
    `);
    
    // 收入统计
    const revenueStats = await pool.query(`
      SELECT 
        COALESCE(SUM(amount), 0) as total,
        COALESCE(SUM(amount) FILTER (WHERE paid_at >= CURRENT_DATE), 0) as today,
        COALESCE(SUM(amount) FILTER (WHERE paid_at >= CURRENT_DATE - INTERVAL '7 days'), 0) as week,
        COALESCE(SUM(amount) FILTER (WHERE paid_at >= CURRENT_DATE - INTERVAL '30 days'), 0) as month
      FROM orders
      WHERE status = 'paid'
    `);
    
    // 流量统计
    const trafficStats = await pool.query(`
      SELECT 
        COALESCE(SUM(traffic_up + traffic_down), 0) as total,
        COALESCE(SUM(traffic_up + traffic_down) FILTER (WHERE created_at >= CURRENT_DATE), 0) as today,
        COALESCE(SUM(traffic_up + traffic_down) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'), 0) as week,
        COALESCE(SUM(traffic_up + traffic_down) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'), 0) as month
      FROM traffic_logs
    `);
    
    // 订单统计
    const orderStats = await pool.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'pending') as pending,
        COUNT(*) FILTER (WHERE status = 'paid') as completed
      FROM orders
    `);
    
    // 节点统计
    const nodeStats = await pool.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'active') as active
      FROM nodes
    `);
    
    const user = userStats.rows[0];
    const revenue = revenueStats.rows[0];
    const traffic = trafficStats.rows[0];
    const order = orderStats.rows[0];
    const node = nodeStats.rows[0];
    
    return {
      totalUsers: parseInt(user.total),
      activeUsers: parseInt(user.active),
      newUsersToday: parseInt(user.new_today),
      newUsersThisWeek: parseInt(user.new_week),
      newUsersThisMonth: parseInt(user.new_month),
      
      totalRevenue: parseFloat(revenue.total),
      todayRevenue: parseFloat(revenue.today),
      weekRevenue: parseFloat(revenue.week),
      monthRevenue: parseFloat(revenue.month),
      
      totalTraffic: parseInt(traffic.total),
      todayTraffic: parseInt(traffic.today),
      weekTraffic: parseInt(traffic.week),
      monthTraffic: parseInt(traffic.month),
      
      totalOrders: parseInt(order.total),
      pendingOrders: parseInt(order.pending),
      completedOrders: parseInt(order.completed),
      
      totalNodes: parseInt(node.total),
      activeNodes: parseInt(node.active),
      totalOnlineUsers: 0,
    };
  }
  
  // 获取用户增长趋势（最近30天）
  static async getUserGrowth(days: number = 30): Promise<UserGrowthData[]> {
    const result = await pool.query(`
      WITH date_series AS (
        SELECT generate_series(
          CURRENT_DATE - INTERVAL '${days} days',
          CURRENT_DATE,
          INTERVAL '1 day'
        )::date as date
      ),
      new_users AS (
        SELECT 
          created_at::date as date,
          COUNT(*) as new_users
        FROM users
        WHERE created_at >= CURRENT_DATE - INTERVAL '${days} days'
        GROUP BY created_at::date
      ),
      cumulative AS (
        SELECT 
          ds.date,
          COALESCE(nu.new_users, 0) as new_users,
          SUM(COALESCE(nu.new_users, 0)) OVER (ORDER BY ds.date) as total_users
        FROM date_series ds
        LEFT JOIN new_users nu ON ds.date = nu.date
      )
      SELECT * FROM cumulative
      ORDER BY date
    `);
    
    return result.rows.map(row => ({
      date: row.date.toISOString().split('T')[0],
      newUsers: parseInt(row.new_users),
      totalUsers: parseInt(row.total_users),
    }));
  }
  
  // 获取收入趋势（最近30天）
  static async getRevenueTrend(days: number = 30): Promise<RevenueData[]> {
    const result = await pool.query(`
      WITH date_series AS (
        SELECT generate_series(
          CURRENT_DATE - INTERVAL '${days} days',
          CURRENT_DATE,
          INTERVAL '1 day'
        )::date as date
      ),
      daily_revenue AS (
        SELECT 
          paid_at::date as date,
          SUM(amount) as revenue,
          COUNT(*) as orders
        FROM orders
        WHERE status = 'paid' AND paid_at >= CURRENT_DATE - INTERVAL '${days} days'
        GROUP BY paid_at::date
      )
      SELECT 
        ds.date,
        COALESCE(dr.revenue, 0) as revenue,
        COALESCE(dr.orders, 0) as orders
      FROM date_series ds
      LEFT JOIN daily_revenue dr ON ds.date = dr.date
      ORDER BY ds.date
    `);
    
    return result.rows.map(row => ({
      date: row.date.toISOString().split('T')[0],
      revenue: parseFloat(row.revenue),
      orders: parseInt(row.orders),
    }));
  }
  
  // 获取流量趋势（最近30天）
  static async getTrafficTrend(days: number = 30): Promise<TrafficData[]> {
    const result = await pool.query(`
      WITH date_series AS (
        SELECT generate_series(
          CURRENT_DATE - INTERVAL '${days} days',
          CURRENT_DATE,
          INTERVAL '1 day'
        )::date as date
      ),
      daily_traffic AS (
        SELECT 
          created_at::date as date,
          SUM(traffic_up) as upload,
          SUM(traffic_down) as download
        FROM traffic_logs
        WHERE created_at >= CURRENT_DATE - INTERVAL '${days} days'
        GROUP BY created_at::date
      )
      SELECT 
        ds.date,
        COALESCE(dt.upload, 0) as upload,
        COALESCE(dt.download, 0) as download,
        COALESCE(dt.upload, 0) + COALESCE(dt.download, 0) as total
      FROM date_series ds
      LEFT JOIN daily_traffic dt ON ds.date = dt.date
      ORDER BY ds.date
    `);
    
    return result.rows.map(row => ({
      date: row.date.toISOString().split('T')[0],
      upload: parseInt(row.upload),
      download: parseInt(row.download),
      total: parseInt(row.total),
    }));
  }
  
  // 获取节点性能统计
  static async getNodePerformance(): Promise<NodePerformance[]> {
    const result = await pool.query(`
      SELECT 
        n.id as node_id,
        n.name as node_name,
        n.region,
        n.online_users,
        COALESCE(SUM(tl.traffic_up + tl.traffic_down), 0) as total_traffic,
        n.load as avg_speed,
        EXTRACT(EPOCH FROM (NOW() - n.last_check)) / 3600 as uptime
      FROM nodes n
      LEFT JOIN traffic_logs tl ON n.id = tl.node_id
      WHERE n.status = 'active'
      GROUP BY n.id, n.name, n.region, n.online_users, n.load, n.last_check
      ORDER BY n.online_users DESC
    `);
    
    return result.rows.map(row => ({
      nodeId: row.node_id,
      nodeName: row.node_name,
      region: row.region,
      onlineUsers: row.online_users || 0,
      totalTraffic: parseInt(row.total_traffic),
      avgSpeed: row.avg_speed || 0,
      uptime: row.uptime || 0,
    }));
  }
  
  // 获取用户分布统计（按地区）
  static async getUserDistribution(): Promise<{ region: string; count: number }[]> {
    const result = await pool.query(`
      SELECT 
        COALESCE(region, 'unknown') as region,
        COUNT(*) as count
      FROM users
      WHERE status = 'active'
      GROUP BY region
      ORDER BY count DESC
    `);
    
    return result.rows.map(row => ({
      region: row.region,
      count: parseInt(row.count),
    }));
  }
  
  // 获取套餐销售统计
  static async getPackageSales(): Promise<{ packageName: string; count: number; revenue: number }[]> {
    const result = await pool.query(`
      SELECT 
        p.name as package_name,
        COUNT(o.id) as count,
        COALESCE(SUM(o.amount), 0) as revenue
      FROM packages p
      LEFT JOIN orders o ON p.id = o.package_id AND o.status = 'paid'
      GROUP BY p.id, p.name
      ORDER BY count DESC
    `);
    
    return result.rows.map(row => ({
      packageName: row.package_name,
      count: parseInt(row.count),
      revenue: parseFloat(row.revenue),
    }));
  }
  
  // 获取实时在线用户
  static async getOnlineUsers(): Promise<{ nodeId: string; nodeName: string; users: number }[]> {
    const result = await pool.query(`
      SELECT 
        n.id as node_id,
        n.name as node_name,
        COUNT(DISTINCT dc.user_id) as users
      FROM nodes n
      LEFT JOIN device_connections dc ON n.id = dc.node_id 
        AND dc.last_activity > NOW() - INTERVAL '5 minutes'
      WHERE n.status = 'active'
      GROUP BY n.id, n.name
      ORDER BY users DESC
    `);
    
    return result.rows.map(row => ({
      nodeId: row.node_id,
      nodeName: row.node_name,
      users: parseInt(row.users),
    }));
  }
}