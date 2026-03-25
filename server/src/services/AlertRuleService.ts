// 告警规则服务 - 自定义告警条件
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export interface AlertRule {
  id: string;
  name: string;
  type: 'user' | 'traffic' | 'revenue' | 'node' | 'order';
  condition: {
    metric: string;
    operator: 'gt' | 'lt' | 'eq' | 'ne' | 'gte' | 'lte';
    threshold: number;
    timeWindow?: number; // 分钟
  };
  actions: {
    type: 'email' | 'webhook' | 'telegram' | 'sms';
    target: string;
    template?: string;
  }[];
  enabled: boolean;
  lastTriggered?: Date;
  createdAt: Date;
}

export interface AlertEvent {
  id: string;
  ruleId: string;
  ruleName: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  data: any;
  triggeredAt: Date;
  acknowledgedAt?: Date;
  acknowledgedBy?: string;
}

export class AlertRuleService {
  // 创建告警规则
  static async createRule(rule: Omit<AlertRule, 'id' | 'createdAt'>): Promise<AlertRule> {
    const result = await pool.query(
      `INSERT INTO alert_rules (name, type, condition, actions, enabled)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [rule.name, rule.type, JSON.stringify(rule.condition), JSON.stringify(rule.actions), rule.enabled]
    );
    return result.rows[0];
  }

  // 获取所有规则
  static async getRules(enabled?: boolean): Promise<AlertRule[]> {
    let query = 'SELECT * FROM alert_rules';
    const params: any[] = [];

    if (enabled !== undefined) {
      query += ' WHERE enabled = $1';
      params.push(enabled);
    }

    const result = await pool.query(query, params);
    return result.rows;
  }

  // 更新规则
  static async updateRule(id: string, data: Partial<AlertRule>): Promise<AlertRule> {
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (data.name) {
      updates.push(`name = $${paramIndex++}`);
      values.push(data.name);
    }
    if (data.condition) {
      updates.push(`condition = $${paramIndex++}`);
      values.push(JSON.stringify(data.condition));
    }
    if (data.actions) {
      updates.push(`actions = $${paramIndex++}`);
      values.push(JSON.stringify(data.actions));
    }
    if (data.enabled !== undefined) {
      updates.push(`enabled = $${paramIndex++}`);
      values.push(data.enabled);
    }

    values.push(id);

    const result = await pool.query(
      `UPDATE alert_rules SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      values
    );
    return result.rows[0];
  }

  // 删除规则
  static async deleteRule(id: string): Promise<void> {
    await pool.query('DELETE FROM alert_rules WHERE id = $1', [id]);
  }

  // 检查规则
  static async checkRule(rule: AlertRule): Promise<{ triggered: boolean; value?: number; message?: string }> {
    const { metric, operator, threshold, timeWindow = 60 } = rule.condition;
    const timeAgo = new Date(Date.now() - timeWindow * 60 * 1000);

    let value: number;

    switch (metric) {
      case 'user_count':
        const userResult = await pool.query(
          'SELECT COUNT(*) as count FROM users WHERE created_at > $1',
          [timeAgo]
        );
        value = parseInt(userResult.rows[0].count);
        break;

      case 'active_users':
        const activeResult = await pool.query(
          'SELECT COUNT(*) as count FROM users WHERE status = $1',
          ['active']
        );
        value = parseInt(activeResult.rows[0].count);
        break;

      case 'revenue':
        const revenueResult = await pool.query(
          'SELECT COALESCE(SUM(amount), 0) as total FROM orders WHERE status = $1 AND paid_at > $2',
          ['paid', timeAgo]
        );
        value = parseFloat(revenueResult.rows[0].total);
        break;

      case 'traffic':
        const trafficResult = await pool.query(
          'SELECT COALESCE(SUM(traffic_up + traffic_down), 0) as total FROM traffic_logs WHERE created_at > $1',
          [timeAgo]
        );
        value = parseInt(trafficResult.rows[0].total) / (1024 * 1024 * 1024); // GB
        break;

      case 'order_count':
        const orderResult = await pool.query(
          'SELECT COUNT(*) as count FROM orders WHERE created_at > $1',
          [timeAgo]
        );
        value = parseInt(orderResult.rows[0].count);
        break;

      case 'node_load':
        const nodeResult = await pool.query(
          'SELECT AVG(load) as avg_load FROM nodes WHERE status = $1',
          ['active']
        );
        value = parseFloat(nodeResult.rows[0].avg_load) || 0;
        break;

      default:
        return { triggered: false };
    }

    const triggered = this.evaluateCondition(value, operator, threshold);

    return {
      triggered,
      value,
      message: triggered
        ? `告警: ${rule.name} - 当前值 ${value} ${operator} 阈值 ${threshold}`
        : undefined,
    };
  }

  // 评估条件
  private static evaluateCondition(value: number, operator: string, threshold: number): boolean {
    switch (operator) {
      case 'gt':
        return value > threshold;
      case 'lt':
        return value < threshold;
      case 'gte':
        return value >= threshold;
      case 'lte':
        return value <= threshold;
      case 'eq':
        return value === threshold;
      case 'ne':
        return value !== threshold;
      default:
        return false;
    }
  }

  // 触发告警
  static async triggerAlert(rule: AlertRule, value: number): Promise<void> {
    const event: Omit<AlertEvent, 'id'> = {
      ruleId: rule.id,
      ruleName: rule.name,
      message: `告警触发: ${rule.name} - 当前值: ${value}, 阈值: ${rule.condition.threshold}`,
      severity: 'warning',
      data: { value, threshold: rule.condition.threshold },
      triggeredAt: new Date(),
    };

    // 记录事件
    await pool.query(
      `INSERT INTO alert_events (rule_id, rule_name, message, severity, data)
       VALUES ($1, $2, $3, $4, $5)`,
      [event.ruleId, event.ruleName, event.message, event.severity, JSON.stringify(event.data)]
    );

    // 执行动作
    for (const action of rule.actions) {
      await this.executeAction(action, event);
    }

    // 更新最后触发时间
    await pool.query(
      'UPDATE alert_rules SET last_triggered = NOW() WHERE id = $1',
      [rule.id]
    );
  }

  // 执行告警动作
  private static async executeAction(action: AlertRule['actions'][0], event: any): Promise<void> {
    switch (action.type) {
      case 'webhook':
        await fetch(action.target, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(event),
        });
        break;

      case 'telegram':
        await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: action.target,
            text: event.message,
          }),
        });
        break;

      case 'email':
        // 邮件发送需要集成邮件服务
        console.log(`发送邮件到 ${action.target}: ${event.message}`);
        break;
    }
  }

  // 运行所有规则检查
  static async runAllChecks(): Promise<AlertEvent[]> {
    const rules = await this.getRules(true);
    const events: AlertEvent[] = [];

    for (const rule of rules) {
      const result = await this.checkRule(rule);
      if (result.triggered) {
        await this.triggerAlert(rule, result.value!);
      }
    }

    return events;
  }

  // 获取告警历史
  static async getAlertHistory(limit: number = 100): Promise<AlertEvent[]> {
    const result = await pool.query(
      'SELECT * FROM alert_events ORDER BY triggered_at DESC LIMIT $1',
      [limit]
    );
    return result.rows;
  }
}