// 域名前置服务
// 通过 CDN 实现域名前置，隐藏真实服务器

export interface DomainFrontingConfig {
  frontDomain: string;    // 前置域名（如 www.bing.com）
  realDomain: string;     // 真实域名
  serverAddress: string;  // 服务器地址
  port: number;
  sni: string;            // TLS SNI
  host: string;           // HTTP Host
}

export class DomainFrontingService {
  // 常用前置域名列表
  static readonly FRONT_DOMAINS = [
    // 高可信度域名
    'www.bing.com',
    'www.microsoft.com',
    'www.office.com',
    'www.outlook.com',
    'www.live.com',
    'www.apple.com',
    'www.icloud.com',
    'www.amazon.com',
    'www.cloudflare.com',
    'www.google.com',
    // CDN 域名
    'cdn.cloudflare.com',
    'ajax.aspnetcdn.com',
    'cdn.jsdelivr.net',
  ];

  // 生成域名前置配置
  static generateConfig(config: DomainFrontingConfig): any {
    return {
      // 客户端连接配置
      client: {
        server: config.serverAddress,
        port: config.port,
        // TLS 层
        tls: {
          sni: config.sni,           // 前置域名（CDN 验证）
          alpn: ['h2', 'http/1.1'],
        },
        // HTTP 层
        http: {
          host: config.host,         // 真实域名（路由）
          path: '/vpn',
        },
      },
      // 服务端配置
      server: {
        listen: config.port,
        tls: {
          cert: `/etc/ssl/${config.realDomain}/cert.pem`,
          key: `/etc/ssl/${config.realDomain}/key.pem`,
        },
        // 允许的 Host 头
        allowedHosts: [config.realDomain, `*.${config.realDomain}`],
      },
    };
  }

  // 生成 V2Ray 域名前置配置
  static generateV2RayConfig(config: DomainFrontingConfig): any {
    return {
      inbounds: [{
        tag: 'domain-fronting',
        port: config.port,
        listen: '0.0.0.0',
        protocol: 'vmess',
        settings: {
          clients: [],
        },
        streamSettings: {
          network: 'h2',
          security: 'tls',
          tlsSettings: {
            serverName: config.realDomain,
            certificates: [{
              certificateFile: `/etc/v2ray/${config.realDomain}.crt`,
              keyFile: `/etc/v2ray/${config.realDomain}.key`,
            }],
          },
          httpSettings: {
            host: [config.realDomain],
            path: '/vpn',
          },
        },
      }],
    };
  }

  // 生成客户端分享链接
  static generateShareLink(config: DomainFrontingConfig & {
    uuid: string;
    name: string;
  }): string {
    const params = new URLSearchParams({
      security: 'tls',
      sni: config.sni,
      host: config.host,
      type: 'h2',
      path: '/vpn',
    });
    
    return `vmess://${Buffer.from(JSON.stringify({
      v: '2',
      ps: config.name,
      add: config.serverAddress,
      port: config.port.toString(),
      id: config.uuid,
      tls: 'tls',
      sni: config.sni,
      host: config.host,
      net: 'h2',
      path: '/vpn',
    })).toString('base64')}`;
  }

  // 检测域名是否支持前置
  static async checkFrontingSupport(domain: string): Promise<{
    supported: boolean;
    cdnProvider?: string;
    reason?: string;
  }> {
    try {
      // 检查域名是否在 CDN 后面
      const res = await fetch(`https://dns.google/resolve?name=${domain}&type=A`);
      const data = await res.json();
      
      if (data.Answer && data.Answer.length > 0) {
        const ip = data.Answer[0].data;
        
        // Cloudflare IP 段
        if (ip.startsWith('162.159.') || ip.startsWith('172.64.') || 
            ip.startsWith('104.16.') || ip.startsWith('104.17.')) {
          return { supported: true, cdnProvider: 'cloudflare' };
        }
        
        // Akamai IP 段
        if (ip.startsWith('23.') || ip.startsWith('104.') || ip.startsWith('184.')) {
          return { supported: true, cdnProvider: 'akamai' };
        }
        
        return { 
          supported: false, 
          reason: '域名不在已知 CDN 后面' 
        };
      }
      
      return { supported: false, reason: '域名解析失败' };
    } catch (error) {
      return { supported: false, reason: '检测失败' };
    }
  }

  // 获取最佳前置域名
  static getBestFrontDomain(): string {
    // 随机选择一个高可信度域名
    const highTrustDomains = this.FRONT_DOMAINS.slice(0, 5);
    return highTrustDomains[Math.floor(Math.random() * highTrustDomains.length)];
  }

  // 生成 Nginx 配置（用于域名前置）
  static generateNginxConfig(config: DomainFrontingConfig): string {
    return `
server {
    listen ${config.port} ssl http2;
    server_name ${config.realDomain};

    ssl_certificate /etc/ssl/${config.realDomain}/cert.pem;
    ssl_certificate_key /etc/ssl/${config.realDomain}/key.pem;

    # 域名前置：对前置域名返回正常网站
    if ($http_host = "${config.sni}") {
        return 200 "OK";
    }

    # 真实服务路由
    location /vpn {
        proxy_pass http://127.0.0.1:10000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }

    # 伪装网站
    location / {
        proxy_pass https://www.bing.com;
        proxy_set_header Host www.bing.com;
        proxy_ssl_server_name on;
    }
}
    `;
  }
}