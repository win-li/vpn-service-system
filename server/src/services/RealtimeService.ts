// WebSocket 实时数据推送服务
import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export class RealtimeService {
  private wss: WebSocketServer;
  private clients: Map<string, WebSocket> = new Map();
  private intervals: Map<string, NodeJS.Timeout> = new Map();

  constructor(server: Server) {
    this.wss = new WebSocketServer({ server, path: '/ws' });
    this.setupWebSocket();
  }

  private setupWebSocket(): void {
    this.wss.on('connection', (ws, req) => {
      const clientId = this.generateClientId();
      this.clients.set(clientId, ws);

      console.log(`WebSocket 客户端连接: ${clientId}`);

      // 发送欢迎消息
      this.send(ws, {
        type: 'connected',
        clientId,
        timestamp: Date.now(),
      });

      // 处理消息
      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          this.handleMessage(clientId, message);
        } catch (error) {
          console.error('消息解析错误:', error);
        }
      });

      // 处理断开
      ws.on('close', () => {
        this.clients.delete(clientId);
        this.stopRealtimeUpdates(clientId);
        console.log(`WebSocket 客户端断开: ${clientId}`);
      });

      // 处理错误
      ws.on('error', (error) => {
        console.error(`WebSocket 错误 (${clientId}):`, error);
      });
    });
  }

  private handleMessage(clientId: string, message: any): void {
    const ws = this.clients.get(clientId);
    if (!ws) return;

    switch (message.type) {
      case 'subscribe':
        this.handleSubscribe(clientId, message.channels);
        break;
      case 'unsubscribe':
        this.handleUnsubscribe(clientId, message.channels);
        break;
      case 'ping':
        this.send(ws, { type: 'pong', timestamp: Date.now() });
        break;
    }
  }

  private handleSubscribe(clientId: string, channels: string[]): void {
    channels.forEach(channel => {
      this.startRealtimeUpdates(clientId, channel);
    });

    const ws = this.clients.get(clientId);
    if (ws) {
      this.send(ws, {
        type: 'subscribed',
        channels,
        timestamp: Date.now(),
      });
    }
  }

  private handleUnsubscribe(clientId: string, channels: string[]): void {
    channels.forEach(channel => {
      this.stopRealtimeUpdates(clientId, channel);
    });
  }

  private startRealtimeUpdates(clientId: string, channel: string): void {
    const intervalKey = `${clientId}:${channel}`;
    
    // 避免重复订阅
    if (this.intervals.has(intervalKey)) return;

    const ws = this.clients.get(clientId);
    if (!ws) return;

    const interval = setInterval(async () => {
      try {
        const data = await this.fetchChannelData(channel);
        this.send(ws, {
          type: 'update',
          channel,
          data,
          timestamp: Date.now(),
        });
      } catch (error) {
        console.error(`获取频道数据错误 (${channel}):`, error);
      }
    }, this.getUpdateInterval(channel));

    this.intervals.set(intervalKey, interval);
  }

  private stopRealtimeUpdates(clientId: string, channel?: string): void {
    if (channel) {
      const intervalKey = `${clientId}:${channel}`;
      const interval = this.intervals.get(intervalKey);
      if (interval) {
        clearInterval(interval);
        this.intervals.delete(intervalKey);
      }
    } else {
      // 停止所有订阅
      this.intervals.forEach((interval, key) => {
        if (key.startsWith(clientId)) {
          clearInterval(interval);
          this.intervals.delete(key);
        }
      });
    }
  }

  private async fetchChannelData(channel: string): Promise<any> {
    switch (channel) {
      case 'overview':
        return this.fetchOverviewData();
      case 'traffic':
        return this.fetchTrafficData();
      case 'users':
        return this.fetchUsersData();
      case 'orders':
        return this.fetchOrdersData();
      case 'nodes':
        return this.fetchNodesData();
      default:
        return null;
    }
  }

  private async fetchOverviewData(): Promise<any> {
    const [users, orders, traffic] = await Promise.all([
      pool.query('SELECT COUNT(*) as count FROM users'),
      pool.query('SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as total FROM orders WHERE status = $1', ['paid']),
      pool.query('SELECT COALESCE(SUM(traffic_up + traffic_down), 0) as total FROM traffic_logs WHERE created_at > NOW() - INTERVAL \'1 hour\''),
    ]);

    return {
      totalUsers: parseInt(users.rows[0].count),
      totalOrders: parseInt(orders.rows[0].count),
      totalRevenue: parseFloat(orders.rows[0].total),
      hourlyTraffic: parseInt(traffic.rows[0].total),
    };
  }

  private async fetchTrafficData(): Promise<any> {
    const result = await pool.query(`
      SELECT 
        EXTRACT(EPOCH FROM created_at) as time,
        SUM(traffic_up) as upload,
        SUM(traffic_down) as download
      FROM traffic_logs
      WHERE created_at > NOW() - INTERVAL '1 hour'
      GROUP BY created_at
      ORDER BY created_at DESC
      LIMIT 60
    `);
    return result.rows;
  }

  private async fetchUsersData(): Promise<any> {
    const result = await pool.query(`
      SELECT 
        COUNT(*) FILTER (WHERE status = 'active') as active,
        COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '1 hour') as new
      FROM users
    `);
    return result.rows[0];
  }

  private async fetchOrdersData(): Promise<any> {
    const result = await pool.query(`
      SELECT 
        COUNT(*) FILTER (WHERE status = 'pending') as pending,
        COUNT(*) FILTER (WHERE status = 'paid' AND paid_at > NOW() - INTERVAL '1 hour') as completed,
        COALESCE(SUM(amount) FILTER (WHERE status = 'paid' AND paid_at > NOW() - INTERVAL '1 hour'), 0) as revenue
      FROM orders
    `);
    return result.rows[0];
  }

  private async fetchNodesData(): Promise<any> {
    const result = await pool.query(`
      SELECT 
        id, name, region, status, online_users, load
      FROM nodes
      WHERE status = 'active'
    `);
    return result.rows;
  }

  private getUpdateInterval(channel: string): number {
    switch (channel) {
      case 'traffic':
        return 5000; // 5秒
      case 'nodes':
        return 10000; // 10秒
      default:
        return 30000; // 30秒
    }
  }

  private send(ws: WebSocket, data: any): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  }

  private generateClientId(): string {
    return `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // 广播消息给所有客户端
  broadcast(channel: string, data: any): void {
    this.clients.forEach((ws) => {
      this.send(ws, {
        type: 'broadcast',
        channel,
        data,
        timestamp: Date.now(),
      });
    });
  }

  // 关闭服务
  close(): void {
    this.intervals.forEach(interval => clearInterval(interval));
    this.wss.close();
  }
}