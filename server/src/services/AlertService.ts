import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export interface Alert {
  type: 'node_offline' | 'node_high_load' | 'traffic_limit' | 'order_failed';
  level: 'info' | 'warning' | 'critical';
  message: string;
  data?: Record<string, any>;
  created_at: Date;
}

export class AlertService {
  // 记录告警
  static async log(alert: Omit<Alert, 'created_at'>): Promise<void> {
    console.log(`[${alert.level.toUpperCase()}] ${alert.type}: ${alert.message}`);
    
    // 可以扩展：发送邮件、推送通知等
  }

  // 检查节点状态
  static async checkNodes(): Promise<Alert[]> {
    const alerts: Alert[] = [];
    
    // 检查离线节点
    const offlineResult = await pool.query(
      "SELECT * FROM nodes WHERE status = 'offline'"
    );
    
    for (const node of offlineResult.rows) {
      alerts.push({
        type: 'node_offline',
        level: 'critical',
        message: `节点 ${node.name} (${node.region}) 已离线`,
        data: { nodeId: node.id },
        created_at: new Date(),
      });
    }
    
    // 检查高负载节点
    const highLoadResult = await pool.query(
      'SELECT * FROM nodes WHERE load > 80 AND status = $1',
      ['active']
    );
    
    for (const node of highLoadResult.rows) {
      alerts.push({
        type: 'node_high_load',
        level: 'warning',
        message: `节点 ${node.name} 负载过高: ${node.load}%`,
        data: { nodeId: node.id, load: node.load },
        created_at: new Date(),
      });
    }
    
    // 记录告警
    for (const alert of alerts) {
      await this.log(alert);
    }
    
    return alerts;
  }

  // 检查用户流量
  static async checkUserTraffic(): Promise<Alert[]> {
    const alerts: Alert[] = [];
    
    // 获取告警阈值
    const configResult = await pool.query(
      "SELECT value FROM system_configs WHERE key = 'traffic_alert_percent'"
    );
    const threshold = parseFloat(configResult.rows[0]?.value || '80');
    
    // 检查接近流量限制的用户
    const result = await pool.query(
      `SELECT u.id, u.email, u.traffic_used, u.traffic_limit
       FROM users u
       WHERE u.traffic_limit > 0 
         AND u.traffic_used >= u.traffic_limit * $1 / 100
         AND u.status = 'active'`,
      [threshold]
    );
    
    for (const user of result.rows) {
      const percent = (user.traffic_used / user.traffic_limit * 100).toFixed(1);
      alerts.push({
        type: 'traffic_limit',
        level: 'warning',
        message: `用户 ${user.email} 流量已使用 ${percent}%`,
        data: { userId: user.id, percent },
        created_at: new Date(),
      });
    }
    
    for (const alert of alerts) {
      await this.log(alert);
    }
    
    return alerts;
  }

  // 发送通知（可扩展）
  static async notify(alert: Alert): Promise<void> {
    // TODO: 实现邮件/短信/推送通知
    console.log(`[NOTIFY] ${alert.message}`);
  }
}

// 定时任务：检查告警
export async function runAlertChecks(): Promise<void> {
  console.log('🔍 运行告警检查...');
  
  const nodeAlerts = await AlertService.checkNodes();
  const trafficAlerts = await AlertService.checkUserTraffic();
  
  const totalAlerts = nodeAlerts.length + trafficAlerts.length;
  console.log(`✅ 告警检查完成，发现 ${totalAlerts} 个告警`);
}