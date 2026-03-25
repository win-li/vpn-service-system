// 自动 CDN 配置服务
// 支持 Cloudflare、Gcore 等 CDN 自动配置

export interface CDNConfig {
  provider: 'cloudflare' | 'gcore' | 'custom';
  domain: string;
  originIp: string;
  proxyEnabled: boolean;
  sslEnabled: boolean;
}

export class CDNService {
  // Cloudflare API 配置
  private static CF_API_URL = 'https://api.cloudflare.com/client/v4';

  // 自动配置 Cloudflare CDN
  static async setupCloudflare(config: {
    apiToken: string;
    domain: string;
    originIp: string;
    proxyEnabled?: boolean;
  }): Promise<{ success: boolean; message: string; records?: any[] }> {
    try {
      const { apiToken, domain, originIp, proxyEnabled = true } = config;

      // 1. 获取 Zone ID
      const zonesRes = await fetch(`${this.CF_API_URL}/zones?name=${domain}`, {
        headers: { 'Authorization': `Bearer ${apiToken}` },
      });
      const zonesData = await zonesRes.json();
      
      if (!zonesData.result || zonesData.result.length === 0) {
        return { success: false, message: '域名未在 Cloudflare 托管' };
      }

      const zoneId = zonesData.result[0].id;

      // 2. 创建 DNS 记录
      const records: any[] = [];

      // 主域名记录
      const mainRecord = await this.createDNSRecord(apiToken, zoneId, {
        type: 'A',
        name: domain,
        content: originIp,
        proxied: proxyEnabled,
      });
      if (mainRecord.success) records.push(mainRecord.record);

      // VPN 子域名记录
      const vpnRecord = await this.createDNSRecord(apiToken, zoneId, {
        type: 'A',
        name: `vpn.${domain}`,
        content: originIp,
        proxied: proxyEnabled,
      });
      if (vpnRecord.success) records.push(vpnRecord.record);

      // API 子域名记录
      const apiRecord = await this.createDNSRecord(apiToken, zoneId, {
        type: 'A',
        name: `api.${domain}`,
        content: originIp,
        proxied: proxyEnabled,
      });
      if (apiRecord.success) records.push(apiRecord.record);

      // 3. 配置 SSL
      await this.setupSSL(apiToken, zoneId);

      return {
        success: true,
        message: 'Cloudflare CDN 配置成功',
        records,
      };
    } catch (error) {
      return { success: false, message: `配置失败: ${error}` };
    }
  }

  // 创建 DNS 记录
  private static async createDNSRecord(
    apiToken: string,
    zoneId: string,
    record: { type: string; name: string; content: string; proxied: boolean }
  ): Promise<{ success: boolean; record?: any }> {
    try {
      const res = await fetch(`${this.CF_API_URL}/zones/${zoneId}/dns_records`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(record),
      });
      const data = await res.json();
      
      if (data.success) {
        return { success: true, record: data.result };
      }
      return { success: false };
    } catch (error) {
      return { success: false };
    }
  }

  // 配置 SSL
  private static async setupSSL(apiToken: string, zoneId: string): Promise<void> {
    try {
      await fetch(`${this.CF_API_URL}/zones/${zoneId}/ssl/universal/settings`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ enabled: 'on' }),
      });
    } catch (error) {
      console.error('SSL 配置失败:', error);
    }
  }

  // 获取最佳 CDN IP
  static async getBestCDNIP(provider: 'cloudflare' | 'gcore'): Promise<string> {
    // Cloudflare 优选 IP
    const cfIPs = [
      '162.159.192.0/24',
      '162.159.193.0/24',
      '162.159.195.0/24',
      '162.159.200.0/24',
      '172.64.0.0/13',
    ];

    // Gcore 优选 IP
    const gcoreIPs = [
      '185.231.160.0/22',
      '185.231.164.0/22',
    ];

    // 随机返回一个优选 IP
    const ips = provider === 'cloudflare' ? cfIPs : gcoreIPs;
    const randomIndex = Math.floor(Math.random() * ips.length);
    const cidr = ips[randomIndex];
    
    // 从 CIDR 中提取第一个 IP
    return cidr.split('/')[0];
  }

  // 生成 CDN 配置
  static generateCDNConfig(config: CDNConfig): any {
    return {
      server: {
        listen: 443,
        server_name: config.domain,
        ssl: {
          enabled: config.sslEnabled,
          certificate: `/etc/ssl/${config.domain}/cert.pem`,
          certificate_key: `/etc/ssl/${config.domain}/key.pem`,
        },
        locations: [
          {
            path: '/',
            proxy_pass: `http://${config.originIp}`,
            proxy_set_header: {
              Host: config.domain,
              'X-Real-IP': '$remote_addr',
              'X-Forwarded-For': '$proxy_add_x_forwarded_for',
              'X-Forwarded-Proto': '$scheme',
            },
          },
          {
            path: '/ws',
            proxy_pass: `http://${config.originIp}`,
            proxy_http_version: '1.1',
            proxy_set_header: {
              Upgrade: '$http_upgrade',
              Connection: '"upgrade"',
              Host: config.domain,
            },
          },
        ],
      },
    };
  }

  // 检测域名是否已配置 CDN
  static async checkCDNStatus(domain: string): Promise<{
    hasCDN: boolean;
    provider?: string;
    ip?: string;
  }> {
    try {
      const res = await fetch(`https://dns.google/resolve?name=${domain}&type=A`);
      const data = await res.json();
      
      if (data.Answer && data.Answer.length > 0) {
        const ip = data.Answer[0].data;
        
        // 检查是否是 Cloudflare IP
        if (ip.startsWith('162.159.') || ip.startsWith('172.64.') || ip.startsWith('104.16.')) {
          return { hasCDN: true, provider: 'cloudflare', ip };
        }
        
        // 检查是否是 Gcore IP
        if (ip.startsWith('185.231.')) {
          return { hasCDN: true, provider: 'gcore', ip };
        }
        
        return { hasCDN: false, ip };
      }
      
      return { hasCDN: false };
    } catch (error) {
      return { hasCDN: false };
    }
  }
}