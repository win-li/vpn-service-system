// 智能分流服务 - 国内外网站自动分流
// 支持规则：直连国内、代理国外、广告拦截

export interface RoutingRule {
  type: 'domain' | 'ip' | 'geoip' | 'geosite';
  value: string;
  outbound: 'direct' | 'proxy' | 'block';
}

export interface SmartRoutingConfig {
  rules: RoutingRule[];
  defaultOutbound: 'direct' | 'proxy';
  dnsConfig: any;
}

export class SmartRoutingService {
  // 中国大陆域名列表（常用）
  static readonly CN_DOMAINS = [
    'cn',
    'com.cn',
    'edu.cn',
    'gov.cn',
    'net.cn',
    'org.cn',
    'baidu.com',
    'qq.com',
    'taobao.com',
    'tmall.com',
    'jd.com',
    'weibo.com',
    'bilibili.com',
    '163.com',
    '126.com',
    'aliyun.com',
    'alicdn.com',
    'tencent.com',
    'weixin.qq.com',
    'douyin.com',
    'tiktokv.com',
    'xiaomi.com',
    'huawei.com',
    'oppo.com',
    'vivo.com',
    'zte.com.cn',
  ];

  // 中国大陆 IP 段（CIDR）
  static readonly CN_IP_RANGES = [
    // 阿里云
    '47.0.0.0/8',
    // 腾讯云
    '43.0.0.0/8',
    // 百度云
    '106.0.0.0/8',
    // 华为云
    '119.0.0.0/8',
    // 中国电信
    '58.0.0.0/8',
    '61.0.0.0/8',
    // 中国联通
    '60.0.0.0/8',
    '123.0.0.0/8',
    // 中国移动
    '39.0.0.0/8',
    '117.0.0.0/8',
  ];

  // 需要代理的国外域名
  static readonly PROXY_DOMAINS = [
    'google.com',
    'googleapis.com',
    'youtube.com',
    'youtu.be',
    'facebook.com',
    'instagram.com',
    'twitter.com',
    'x.com',
    'telegram.org',
    't.me',
    'whatsapp.com',
    'github.com',
    'githubusercontent.com',
    'gitlab.com',
    'stackoverflow.com',
    'reddit.com',
    'discord.com',
    'discord.gg',
    'twitch.tv',
    'netflix.com',
    'spotify.com',
    'openai.com',
    'anthropic.com',
    'cloudflare.com',
    'amazon.com',
    'aws.amazon.com',
    'azure.microsoft.com',
    'microsoft.com',
    'apple.com',
    'icloud.com',
  ];

  // 广告域名（拦截）
  static readonly AD_DOMAINS = [
    'ad.com',
    'ads.com',
    'advertising.com',
    'doubleclick.net',
    'googlesyndication.com',
    'googleadservices.com',
    'google-analytics.com',
    'facebook.net',
    'fbcdn.net',
    'analytics.com',
    'tracker.com',
    'tracking.com',
  ];

  // 生成 Xray 路由规则
  static generateXrayRouting(): any {
    const rules: any[] = [];

    // 广告拦截规则
    this.AD_DOMAINS.forEach(domain => {
      rules.push({
        type: 'field',
        domain: [`domain:${domain}`],
        outboundTag: 'block',
      });
    });

    // 国内直连规则
    rules.push({
      type: 'field',
      domain: ['geosite:cn'],
      outboundTag: 'direct',
    });

    rules.push({
      type: 'field',
      ip: ['geoip:cn', 'geoip:private'],
      outboundTag: 'direct',
    });

    // 国外代理规则
    this.PROXY_DOMAINS.forEach(domain => {
      rules.push({
        type: 'field',
        domain: [`domain:${domain}`],
        outboundTag: 'proxy',
      });
    });

    // 默认代理
    rules.push({
      type: 'field',
      domain: ['geosite:geolocation-!cn'],
      outboundTag: 'proxy',
    });

    return {
      domainStrategy: 'IPIfNonMatch',
      rules,
    };
  }

  // 生成 SingBox 路由规则
  static generateSingBoxRouting(): any {
    const rules: any[] = [];

    // 广告拦截
    rules.push({
      outbound: 'block',
      domain: this.AD_DOMAINS.map(d => `${d}`),
    });

    // 国内直连
    rules.push({
      outbound: 'direct',
      geoip: ['cn'],
    });

    rules.push({
      outbound: 'direct',
      geosite: ['cn'],
    });

    // 国外代理
    rules.push({
      outbound: 'proxy',
      domain: this.PROXY_DOMAINS.map(d => `${d}`),
    });

    return rules;
  }

  // 生成 DNS 配置（国内外分流 DNS）
  static generateDNSConfig(): any {
    return {
      servers: [
        {
          tag: 'dns_proxy',
          address: '8.8.8.8',
          detour: 'proxy',
        },
        {
          tag: 'dns_direct',
          address: '223.5.5.5',
          detour: 'direct',
        },
        {
          tag: 'dns_block',
          address: '127.0.0.1',
        },
      ],
      rules: [
        {
          outboundTag: 'any',
          server: 'dns_direct',
          type: 'field',
          domain: ['geosite:cn'],
        },
        {
          outboundTag: 'any',
          server: 'dns_proxy',
          type: 'field',
          domain: ['geosite:geolocation-!cn'],
        },
      ],
      tag: 'dns_in',
    };
  }

  // 检测域名是否需要代理
  static needsProxy(domain: string): boolean {
    const domainLower = domain.toLowerCase();
    
    // 检查是否是广告域名
    if (this.AD_DOMAINS.some(ad => domainLower.includes(ad))) {
      return false; // 广告应该拦截，不是代理
    }
    
    // 检查是否是国内域名
    if (this.CN_DOMAINS.some(cn => domainLower.endsWith(cn) || domainLower === cn)) {
      return false; // 国内直连
    }
    
    // 检查是否是已知需要代理的域名
    if (this.PROXY_DOMAINS.some(proxy => domainLower.includes(proxy))) {
      return true;
    }
    
    // 默认代理（国外网站）
    return true;
  }

  // 检测 IP 是否需要代理
  static ipNeedsProxy(ip: string): boolean {
    // 简单检查是否是私有 IP
    if (ip.startsWith('192.168.') || 
        ip.startsWith('10.') || 
        ip.startsWith('172.16.') ||
        ip.startsWith('127.')) {
      return false;
    }
    
    // 检查是否是中国 IP 段
    for (const range of this.CN_IP_RANGES) {
      const prefix = range.split('/')[0];
      if (ip.startsWith(prefix.split('.').slice(0, 2).join('.'))) {
        return false;
      }
    }
    
    return true;
  }

  // 生成客户端路由配置
  static generateClientConfig(): any {
    return {
      routing: this.generateXrayRouting(),
      dns: this.generateDNSConfig(),
    };
  }
}