// 自定义仪表盘服务 - 用户自定义布局
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export interface DashboardWidget {
  id: string;
  type: 'chart' | 'statistic' | 'table' | 'map';
  title: string;
  dataSource: string;
  config: any;
  position: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
}

export interface DashboardLayout {
  id: string;
  userId: string;
  name: string;
  widgets: DashboardWidget[];
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class DashboardService {
  // 获取用户仪表盘
  static async getUserDashboard(userId: string): Promise<DashboardLayout | null> {
    const result = await pool.query(
      'SELECT * FROM user_dashboards WHERE user_id = $1 AND is_default = true',
      [userId]
    );
    return result.rows[0] || null;
  }

  // 获取用户所有仪表盘
  static async getUserDashboards(userId: string): Promise<DashboardLayout[]> {
    const result = await pool.query(
      'SELECT * FROM user_dashboards WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );
    return result.rows;
  }

  // 创建仪表盘
  static async createDashboard(data: {
    userId: string;
    name: string;
    widgets: DashboardWidget[];
    isDefault?: boolean;
  }): Promise<DashboardLayout> {
    const result = await pool.query(
      `INSERT INTO user_dashboards (user_id, name, widgets, is_default)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [data.userId, data.name, JSON.stringify(data.widgets), data.isDefault || false]
    );
    return result.rows[0];
  }

  // 更新仪表盘
  static async updateDashboard(
    dashboardId: string,
    data: Partial<DashboardLayout>
  ): Promise<DashboardLayout> {
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (data.name) {
      updates.push(`name = $${paramIndex++}`);
      values.push(data.name);
    }
    if (data.widgets) {
      updates.push(`widgets = $${paramIndex++}`);
      values.push(JSON.stringify(data.widgets));
    }
    if (data.isDefault !== undefined) {
      updates.push(`is_default = $${paramIndex++}`);
      values.push(data.isDefault);
    }

    values.push(dashboardId);

    const result = await pool.query(
      `UPDATE user_dashboards SET ${updates.join(', ')}, updated_at = NOW()
       WHERE id = $${paramIndex}
       RETURNING *`,
      values
    );
    return result.rows[0];
  }

  // 删除仪表盘
  static async deleteDashboard(dashboardId: string): Promise<void> {
    await pool.query('DELETE FROM user_dashboards WHERE id = $1', [dashboardId]);
  }

  // 设置默认仪表盘
  static async setDefaultDashboard(userId: string, dashboardId: string): Promise<void> {
    await pool.query('UPDATE user_dashboards SET is_default = false WHERE user_id = $1', [userId]);
    await pool.query('UPDATE user_dashboards SET is_default = true WHERE id = $1', [dashboardId]);
  }

  // 添加 Widget
  static async addWidget(
    dashboardId: string,
    widget: DashboardWidget
  ): Promise<DashboardLayout> {
    const result = await pool.query(
      'SELECT widgets FROM user_dashboards WHERE id = $1',
      [dashboardId]
    );
    
    const widgets = [...result.rows[0].widgets, widget];
    
    return this.updateDashboard(dashboardId, { widgets: widgets as any });
  }

  // 更新 Widget
  static async updateWidget(
    dashboardId: string,
    widgetId: string,
    widgetData: Partial<DashboardWidget>
  ): Promise<DashboardLayout> {
    const result = await pool.query(
      'SELECT widgets FROM user_dashboards WHERE id = $1',
      [dashboardId]
    );
    
    const widgets = result.rows[0].widgets.map((w: DashboardWidget) =>
      w.id === widgetId ? { ...w, ...widgetData } : w
    );
    
    return this.updateDashboard(dashboardId, { widgets: widgets as any });
  }

  // 删除 Widget
  static async removeWidget(
    dashboardId: string,
    widgetId: string
  ): Promise<DashboardLayout> {
    const result = await pool.query(
      'SELECT widgets FROM user_dashboards WHERE id = $1',
      [dashboardId]
    );
    
    const widgets = result.rows[0].widgets.filter(
      (w: DashboardWidget) => w.id !== widgetId
    );
    
    return this.updateDashboard(dashboardId, { widgets: widgets as any });
  }

  // 更新 Widget 位置
  static async updateWidgetPositions(
    dashboardId: string,
    positions: { id: string; x: number; y: number; w: number; h: number }[]
  ): Promise<DashboardLayout> {
    const result = await pool.query(
      'SELECT widgets FROM user_dashboards WHERE id = $1',
      [dashboardId]
    );
    
    const widgets = result.rows[0].widgets.map((w: DashboardWidget) => {
      const pos = positions.find(p => p.id === w.id);
      return pos ? { ...w, position: pos } : w;
    });
    
    return this.updateDashboard(dashboardId, { widgets: widgets as any });
  }

  // 获取默认 Widget 模板
  static getDefaultWidgets(): DashboardWidget[] {
    return [
      {
        id: 'widget-users',
        type: 'statistic',
        title: '用户总数',
        dataSource: 'users/count',
        config: { icon: 'UserOutlined', color: '#1890ff' },
        position: { x: 0, y: 0, w: 3, h: 2 },
      },
      {
        id: 'widget-revenue',
        type: 'statistic',
        title: '总收入',
        dataSource: 'orders/revenue',
        config: { icon: 'DollarOutlined', color: '#52c41a' },
        position: { x: 3, y: 0, w: 3, h: 2 },
      },
      {
        id: 'widget-traffic',
        type: 'statistic',
        title: '总流量',
        dataSource: 'traffic/total',
        config: { icon: 'CloudOutlined', color: '#722ed1' },
        position: { x: 6, y: 0, w: 3, h: 2 },
      },
      {
        id: 'widget-orders',
        type: 'statistic',
        title: '订单数',
        dataSource: 'orders/count',
        config: { icon: 'ShoppingCartOutlined', color: '#faad14' },
        position: { x: 9, y: 0, w: 3, h: 2 },
      },
      {
        id: 'widget-user-growth',
        type: 'chart',
        title: '用户增长趋势',
        dataSource: 'analytics/user-growth',
        config: { chartType: 'line' },
        position: { x: 0, y: 2, w: 6, h: 4 },
      },
      {
        id: 'widget-revenue-trend',
        type: 'chart',
        title: '收入趋势',
        dataSource: 'analytics/revenue-trend',
        config: { chartType: 'bar' },
        position: { x: 6, y: 2, w: 6, h: 4 },
      },
    ];
  }
}