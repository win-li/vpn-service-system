// Hysteria2 协议配置生成器
// 基于 QUIC 的高速代理协议

export interface Hysteria2Config {
  serverAddress: string;
  serverPort: number;
  password: string;
  uploadMbps: number;
  downloadMbps: number;
  sni?: string;
  alpn?: string;
}

export class Hysteria2Generator {
  // 生成服务端配置
  static generateServerConfig(config: {
    port: number;
    password: string;
    certFile: string;
    keyFile: string;
    uploadMbps?: number;
    downloadMbps?: number;
  }): string {
    return `
listen: :${config.port}

tls:
  cert: ${config.certFile}
  key: ${config.keyFile}

auth:
  type: password
  password: ${config.password}

masquerade:
  type: proxy
  proxy:
    url: https://www.bing.com
    rewriteHost: true

bandwidth:
  up: ${config.uploadMbps || 100} mbps
  down: ${config.downloadMbps || 100} mbps
    `;
  }

  // 生成客户端配置
  static generateClientConfig(config: Hysteria2Config): string {
    return `
server: ${config.serverAddress}:${config.serverPort}

auth: ${config.password}

bandwidth:
  up: ${config.uploadMbps} mbps
  down: ${config.downloadMbps} mbps

socks5:
  listen: 127.0.0.1:1080

http:
  listen: 127.0.0.1:8080

tls:
  sni: ${config.sni || config.serverAddress}
  alpn:
    - h3
    `;
  }

  // 生成分享链接
  static generateShareLink(config: Hysteria2Config & { name: string }): string {
    const params = new URLSearchParams({
      up: `${config.uploadMbps}mbps`,
      down: `${config.downloadMbps}mbps`,
      sni: config.sni || config.serverAddress,
      alpn: 'h3',
      insecure: '0',
    });
    
    return `hysteria2://${config.password}@${config.serverAddress}:${config.serverPort}?${params.toString()}#${encodeURIComponent(config.name)}`;
  }

  // 生成 SingBox 入站配置
  static generateSingBoxInbound(config: {
    port: number;
    password: string;
    certFile: string;
    keyFile: string;
  }): any {
    return {
      type: 'hysteria2',
      tag: 'hysteria2-in',
      listen: '::',
      listen_port: config.port,
      users: [{
        password: config.password,
      }],
      tls: {
        enabled: true,
        certificate_path: config.certFile,
        key_path: config.keyFile,
        alpn: ['h3'],
      },
    };
  }

  // 生成 SingBox 出站配置
  static generateSingBoxOutbound(config: Hysteria2Config): any {
    return {
      type: 'hysteria2',
      tag: 'hysteria2-out',
      server: config.serverAddress,
      server_port: config.serverPort,
      password: config.password,
      tls: {
        enabled: true,
        server_name: config.sni || config.serverAddress,
        alpn: ['h3'],
        insecure: false,
      },
      bandwidth: {
        up: `${config.uploadMbps} mbps`,
        down: `${config.downloadMbps} mbps`,
      },
    };
  }

  // 计算推荐带宽
  static calculateBandwidth(latency: number, packetLoss: number): {
    uploadMbps: number;
    downloadMbps: number;
  } {
    // 基于延迟和丢包率计算推荐带宽
    // 延迟越低、丢包越少，推荐带宽越高
    const baseBandwidth = 100;
    const latencyFactor = Math.max(0.5, 1 - latency / 500);
    const lossFactor = Math.max(0.5, 1 - packetLoss * 10);
    
    const bandwidth = Math.round(baseBandwidth * latencyFactor * lossFactor);
    
    return {
      uploadMbps: bandwidth,
      downloadMbps: bandwidth,
    };
  }
}