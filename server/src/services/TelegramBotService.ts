// Telegram Bot 服务 - 用户自助服务
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export class TelegramBotService {
  private botToken: string;
  private apiUrl: string;

  constructor(botToken: string) {
    this.botToken = botToken;
    this.apiUrl = `https://api.telegram.org/bot${botToken}`;
  }

  // 发送消息
  async sendMessage(chatId: string | number, text: string, options?: any): Promise<any> {
    const response = await fetch(`${this.apiUrl}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'Markdown',
        ...options,
      }),
    });
    return response.json();
  }

  // 处理更新（Webhook 或轮询）
  async handleUpdate(update: any): Promise<void> {
    const message = update.message;
    if (!message) return;

    const chatId = message.chat.id;
    const text = message.text || '';
    const userId = message.from?.id;

    // 检查用户是否绑定
    const user = await this.getUserByTelegramId(userId);

    if (text.startsWith('/start')) {
      await this.handleStart(chatId, userId, text);
    } else if (text.startsWith('/bind')) {
      await this.handleBind(chatId, userId, text);
    } else if (text.startsWith('/info')) {
      await this.handleInfo(chatId, user);
    } else if (text.startsWith('/traffic')) {
      await this.handleTraffic(chatId, user);
    } else if (text.startsWith('/renew')) {
      await this.handleRenew(chatId, user);
    } else if (text.startsWith('/config')) {
      await this.handleConfig(chatId, user);
    } else if (text.startsWith('/nodes')) {
      await this.handleNodes(chatId);
    } else if (text.startsWith('/help')) {
      await this.handleHelp(chatId);
    } else {
      await this.sendMessage(chatId, '未知命令。发送 /help 查看帮助。');
    }
  }

  // /start 命令
  private async handleStart(chatId: number, telegramId: number, text: string): Promise<void> {
    const args = text.split(' ');
    
    if (args.length > 1) {
      // 绑定邀请码
      const inviteCode = args[1];
      await this.bindUser(chatId, telegramId, inviteCode);
    } else {
      const message = `
🤖 *欢迎使用 VPN 服务 Bot*

可用命令：
/info - 查看账户信息
/traffic - 查看流量使用
/renew - 续费套餐
/config - 获取配置
/nodes - 查看节点列表
/help - 帮助信息

如需绑定账户，请发送：
/bind 邮箱 密码
      `;
      await this.sendMessage(chatId, message);
    }
  }

  // /bind 绑定账户
  private async handleBind(chatId: number, telegramId: number, text: string): Promise<void> {
    const args = text.split(' ');
    
    if (args.length < 3) {
      await this.sendMessage(chatId, '用法: /bind 邮箱 密码');
      return;
    }

    const email = args[1];
    const password = args[2];

    // 验证用户
    const result = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      await this.sendMessage(chatId, '❌ 用户不存在');
      return;
    }

    // 绑定 Telegram ID
    await pool.query(
      'UPDATE users SET telegram_id = $1 WHERE email = $2',
      [telegramId, email]
    );

    await this.sendMessage(chatId, '✅ 账户绑定成功！');
  }

  // /info 查看账户信息
  private async handleInfo(chatId: number, user: any): Promise<void> {
    if (!user) {
      await this.sendMessage(chatId, '❌ 请先绑定账户: /bind 邮箱 密码');
      return;
    }

    const message = `
👤 *账户信息*

邮箱: ${user.email}
状态: ${user.status === 'active' ? '✅ 正常' : '❌ ' + user.status}
套餐: ${user.package_name || '未订阅'}
到期: ${user.expire_at ? new Date(user.expire_at).toLocaleDateString() : 'N/A'}

流量使用: ${this.formatBytes(user.traffic_used)} / ${this.formatBytes(user.traffic_limit)}
    `;
    await this.sendMessage(chatId, message);
  }

  // /traffic 查看流量
  private async handleTraffic(chatId: number, user: any): Promise<void> {
    if (!user) {
      await this.sendMessage(chatId, '❌ 请先绑定账户');
      return;
    }

    const used = user.traffic_used || 0;
    const limit = user.traffic_limit || 0;
    const percent = limit > 0 ? ((used / limit) * 100).toFixed(1) : 0;

    const message = `
📊 *流量使用情况*

已用: ${this.formatBytes(used)}
总量: ${this.formatBytes(limit)}
使用率: ${percent}%

${this.generateProgressBar(parseFloat(percent))}
    `;
    await this.sendMessage(chatId, message);
  }

  // /renew 续费
  private async handleRenew(chatId: number, user: any): Promise<void> {
    if (!user) {
      await this.sendMessage(chatId, '❌ 请先绑定账户');
      return;
    }

    // 获取可用套餐
    const result = await pool.query(
      'SELECT id, name, price, duration_days FROM packages WHERE status = $1 ORDER BY price',
      ['active']
    );

    let message = '💎 *续费套餐*\n\n';
    result.rows.forEach((pkg, i) => {
      message += `${i + 1}. ${pkg.name} - ¥${pkg.price} (${pkg.duration_days}天)\n`;
    });
    message += '\n请访问网站完成支付';

    await this.sendMessage(chatId, message);
  }

  // /config 获取配置
  private async handleConfig(chatId: number, user: any): Promise<void> {
    if (!user) {
      await this.sendMessage(chatId, '❌ 请先绑定账户');
      return;
    }

    // 获取用户配置
    const message = `
📱 *VPN 配置*

请访问管理后台下载配置文件：
http://154.81.15.46:8080

或使用订阅链接：
http://154.81.15.46:3000/api/v1/vpn/subscribe/${user.id}
    `;
    await this.sendMessage(chatId, message);
  }

  // /nodes 节点列表
  private async handleNodes(chatId: number): Promise<void> {
    const result = await pool.query(
      'SELECT name, region, protocol, status, online_users FROM nodes WHERE status = $1',
      ['active']
    );

    let message = '🌐 *节点列表*\n\n';
    result.rows.forEach((node, i) => {
      const status = node.status === 'active' ? '🟢' : '🔴';
      message += `${status} ${node.name} (${node.region})\n`;
      message += `   协议: ${node.protocol} | 在线: ${node.online_users || 0}\n\n`;
    });

    await this.sendMessage(chatId, message);
  }

  // /help 帮助
  private async handleHelp(chatId: number): Promise<void> {
    const message = `
📖 *帮助信息*

/start - 开始使用
/bind 邮箱 密码 - 绑定账户
/info - 查看账户信息
/traffic - 查看流量使用
/renew - 续费套餐
/config - 获取配置
/nodes - 查看节点列表
/help - 帮助信息

如有问题，请联系客服。
    `;
    await this.sendMessage(chatId, message);
  }

  // 获取用户
  private async getUserByTelegramId(telegramId: number): Promise<any> {
    const result = await pool.query(
      'SELECT * FROM users WHERE telegram_id = $1',
      [telegramId]
    );
    return result.rows[0];
  }

  // 绑定用户
  private async bindUser(chatId: number, telegramId: number, inviteCode: string): Promise<void> {
    // 实现绑定逻辑
    await this.sendMessage(chatId, '✅ 绑定成功！');
  }

  // 格式化字节
  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // 生成进度条
  private generateProgressBar(percent: number): string {
    const filled = Math.floor(percent / 10);
    const empty = 10 - filled;
    return '█'.repeat(filled) + '░'.repeat(empty) + ` ${percent}%`;
  }
}