import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export interface Node {
  id: string;
  name: string;
  region: string;
  country?: string;
  host: string;
  port: number;
  protocol: 'wireguard' | 'v2ray' | 'shadowsocks' | 'l2tp';
  config: Record<string, any>;
  status: 'active' | 'maintenance' | 'offline';
  load: number;
  online_users: number;
  uptime_percent: number;
  total_upload: number;
  total_download: number;
  tags: string[];
  created_at: Date;
  updated_at: Date;
  last_check_at?: Date;
}

export interface CreateNodeInput {
  name: string;
  region: string;
  country?: string;
  host: string;
  port: number;
  protocol: Node['protocol'];
  config?: Record<string, any>;
  tags?: string[];
}

export class NodeModel {
  // 创建节点
  static async create(data: CreateNodeInput): Promise<Node> {
    const { name, region, country, host, port, protocol, config = {}, tags = [] } = data;
    
    const result = await pool.query(
      `INSERT INTO nodes (name, region, country, host, port, protocol, config, tags)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [name, region, country, host, port, protocol, JSON.stringify(config), tags]
    );
    
    return result.rows[0];
  }

  // 获取所有节点
  static async findAll(): Promise<Node[]> {
    const result = await pool.query(
      'SELECT * FROM nodes ORDER BY region, name'
    );
    return result.rows;
  }

  // 获取活跃节点
  static async findActive(): Promise<Node[]> {
    const result = await pool.query(
      "SELECT * FROM nodes WHERE status = 'active' ORDER BY load ASC"
    );
    return result.rows;
  }

  // 按地区获取节点
  static async findByRegion(region: string): Promise<Node[]> {
    const result = await pool.query(
      'SELECT * FROM nodes WHERE region = $1 AND status = $2 ORDER BY load ASC',
      [region, 'active']
    );
    return result.rows;
  }

  // 按协议获取节点
  static async findByProtocol(protocol: string): Promise<Node[]> {
    const result = await pool.query(
      'SELECT * FROM nodes WHERE protocol = $1 AND status = $2 ORDER BY load ASC',
      [protocol, 'active']
    );
    return result.rows;
  }

  // 按ID获取节点
  static async findById(id: string): Promise<Node | null> {
    const result = await pool.query(
      'SELECT * FROM nodes WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  // 更新节点
  static async update(id: string, data: Partial<Node>): Promise<Node | null> {
    const fields = Object.keys(data);
    const values = Object.values(data);
    
    const setClause = fields.map((field, i) => {
      if (field === 'config') {
        return `config = $${i + 2}::jsonb`;
      }
      return `${field} = $${i + 2}`;
    }).join(', ');
    
    const result = await pool.query(
      `UPDATE nodes SET ${setClause} WHERE id = $1 RETURNING *`,
      [id, ...values]
    );
    
    return result.rows[0] || null;
  }

  // 删除节点
  static async delete(id: string): Promise<boolean> {
    const result = await pool.query(
      'DELETE FROM nodes WHERE id = $1',
      [id]
    );
    return result.rowCount > 0;
  }

  // 更新节点状态
  static async updateStatus(id: string, status: Node['status']): Promise<void> {
    await pool.query(
      'UPDATE nodes SET status = $2 WHERE id = $1',
      [id, status]
    );
  }

  // 更新节点负载
  static async updateLoad(id: string, load: number, onlineUsers: number): Promise<void> {
    await pool.query(
      'UPDATE nodes SET load = $2, online_users = $3, last_check_at = NOW() WHERE id = $1',
      [id, load, onlineUsers]
    );
  }

  // 更新流量统计
  static async updateTraffic(id: string, upload: number, download: number): Promise<void> {
    await pool.query(
      'UPDATE nodes SET total_upload = total_upload + $2, total_download = total_download + $3 WHERE id = $1',
      [id, upload, download]
    );
  }

  // 获取最佳节点（负载最低）
  static async getBestNode(protocol?: string, region?: string): Promise<Node | null> {
    let query = "SELECT * FROM nodes WHERE status = 'active'";
    const params: any[] = [];
    
    if (protocol) {
      params.push(protocol);
      query += ` AND protocol = $${params.length}`;
    }
    
    if (region) {
      params.push(region);
      query += ` AND region = $${params.length}`;
    }
    
    query += ' ORDER BY load ASC LIMIT 1';
    
    const result = await pool.query(query, params);
    return result.rows[0] || null;
  }

  // 节点统计
  static async getStats(): Promise<{
    total: number;
    active: number;
    byRegion: Record<string, number>;
    byProtocol: Record<string, number>;
  }> {
    const totalResult = await pool.query('SELECT COUNT(*) FROM nodes');
    const activeResult = await pool.query("SELECT COUNT(*) FROM nodes WHERE status = 'active'");
    const regionResult = await pool.query('SELECT region, COUNT(*) as count FROM nodes GROUP BY region');
    const protocolResult = await pool.query('SELECT protocol, COUNT(*) as count FROM nodes GROUP BY protocol');
    
    const byRegion: Record<string, number> = {};
    regionResult.rows.forEach(row => {
      byRegion[row.region] = parseInt(row.count);
    });
    
    const byProtocol: Record<string, number> = {};
    protocolResult.rows.forEach(row => {
      byProtocol[row.protocol] = parseInt(row.count);
    });
    
    return {
      total: parseInt(totalResult.rows[0].count),
      active: parseInt(activeResult.rows[0].count),
      byRegion,
      byProtocol,
    };
  }
}

export default pool;