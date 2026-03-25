import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// 用户限速配置
export interface UserLimit {
  userId: string;
  maxSpeed?: number;       // 最大速度 (Mbps)
  maxDevices?: number;     // 最大设备数
  currentDevices?: number; // 当前在线设备数
  enabled: boolean;
}

// 设备连接记录
export interface DeviceConnection {
  id: string;
  userId: string;
  deviceId: string;
  nodeIp: string;
  connectedAt: Date;
  lastActivity: Date;
  trafficUp: number;
  trafficDown: number;
}

export class UserLimitService {
  // 设置用户限速
  static async setUserSpeedLimit(userId: string, maxSpeed: number): Promise<void> {
    await pool.query(
      `INSERT INTO user_limits (user_id, max_speed, enabled)
       VALUES ($1, $2, true)
       ON CONFLICT (user_id) 
       DO UPDATE SET max_speed = $2`,
      [userId, maxSpeed]
    );
  }

  // 设置用户设备数限制
  static async setUserDeviceLimit(userId: string, maxDevices: number): Promise<void> {
    await pool.query(
      `INSERT INTO user_limits (user_id, max_devices, enabled)
       VALUES ($1, $2, true)
       ON CONFLICT (user_id) 
       DO UPDATE SET max_devices = $2`,
      [userId, maxDevices]
    );
  }

  // 获取用户限制配置
  static async getUserLimit(userId: string): Promise<UserLimit | null> {
    const result = await pool.query(
      'SELECT * FROM user_limits WHERE user_id = $1',
      [userId]
    );
    return result.rows[0] || null;
  }

  // 检查用户是否可以连接新设备
  static async canConnectDevice(userId: string): Promise<{ allowed: boolean; reason?: string }> {
    const limit = await this.getUserLimit(userId);
    
    if (!limit || !limit.enabled) {
      return { allowed: true };
    }
    
    if (!limit.maxDevices) {
      return { allowed: true };
    }
    
    // 获取当前在线设备数
    const result = await pool.query(
      `SELECT COUNT(DISTINCT device_id) as count 
       FROM device_connections 
       WHERE user_id = $1 AND last_activity > NOW() - INTERVAL '5 minutes'`,
      [userId]
    );
    
    const currentDevices = parseInt(result.rows[0].count);
    
    if (currentDevices >= limit.maxDevices) {
      return { 
        allowed: false, 
        reason: `已达到最大设备数限制 (${limit.maxDevices} 个)` 
      };
    }
    
    return { allowed: true };
  }

  // 记录设备连接
  static async recordDeviceConnection(
    userId: string,
    deviceId: string,
    nodeIp: string
  ): Promise<void> {
    await pool.query(
      `INSERT INTO device_connections (user_id, device_id, node_ip, connected_at, last_activity)
       VALUES ($1, $2, $3, NOW(), NOW())
       ON CONFLICT (user_id, device_id) 
       DO UPDATE SET 
         node_ip = $3, 
         last_activity = NOW()`,
      [userId, deviceId, nodeIp]
    );
  }

  // 更新设备活动时间
  static async updateDeviceActivity(userId: string, deviceId: string): Promise<void> {
    await pool.query(
      `UPDATE device_connections 
       SET last_activity = NOW() 
       WHERE user_id = $1 AND device_id = $2`,
      [userId, deviceId]
    );
  }

  // 记录设备流量
  static async recordDeviceTraffic(
    userId: string,
    deviceId: string,
    trafficUp: number,
    trafficDown: number
  ): Promise<void> {
    await pool.query(
      `UPDATE device_connections 
       SET 
         traffic_up = traffic_up + $3,
         traffic_down = traffic_down + $4,
         last_activity = NOW()
       WHERE user_id = $1 AND device_id = $2`,
      [userId, deviceId, trafficUp, trafficDown]
    );
  }

  // 获取用户在线设备列表
  static async getOnlineDevices(userId: string): Promise<DeviceConnection[]> {
    const result = await pool.query(
      `SELECT * FROM device_connections 
       WHERE user_id = $1 AND last_activity > NOW() - INTERVAL '5 minutes'
       ORDER BY last_activity DESC`,
      [userId]
    );
    return result.rows;
  }

  // 断开设备连接
  static async disconnectDevice(userId: string, deviceId: string): Promise<void> {
    await pool.query(
      `DELETE FROM device_connections 
       WHERE user_id = $1 AND device_id = $2`,
      [userId, deviceId]
    );
  }

  // 清理过期连接（超过5分钟无活动）
  static async cleanupStaleConnections(): Promise<void> {
    await pool.query(
      `DELETE FROM device_connections 
       WHERE last_activity < NOW() - INTERVAL '5 minutes'`
    );
  }

  // 获取用户当前速度限制
  static async getUserSpeedLimit(userId: string): Promise<number | null> {
    const limit = await this.getUserLimit(userId);
    return limit?.maxSpeed || null;
  }

  // 批量设置套餐用户的设备限制
  static async setPackageDeviceLimits(packageId: string, maxDevices: number): Promise<void> {
    await pool.query(
      `INSERT INTO user_limits (user_id, max_devices, enabled)
       SELECT id, $2, true
       FROM users
       WHERE package_id = $1
       ON CONFLICT (user_id) 
       DO UPDATE SET max_devices = $2`,
      [packageId, maxDevices]
    );
  }
}