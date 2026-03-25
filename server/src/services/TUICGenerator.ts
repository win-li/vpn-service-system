// TUIC 协议配置生成器
// 基于 QUIC 的新一代代理协议

export interface TUICConfig {
  serverAddress: string;
  serverPort: number;
  uuid: string;
  password: string;
  congestionController: 'cubic' | 'bbr' | 'new_reno';
  udpRelayMode: 'native' | 'quic';
  zeroRttHandshake: boolean;
}

export class TUICGenerator {
  // 生成 UUID
  static generateUUID(): string {
    return crypto.randomUUID();
  }

  // 生成服务端配置
  static generateServerConfig(config: {
    port: number;
    users: { uuid: string; password: string }[];
    certFile: string;
    keyFile: string;
    congestionController?: 'cubic' | 'bbr' | 'new_reno';
  }): string {
    const usersConfig = config.users.map(u => 
      `  "${u.uuid}": "${u.password}"`
    ).join(',\n');

    return `
{
  "server": {
    "listen": "[::]:${config.port}",
    "users": {
${usersConfig}
    },
    "congestion_control": "${config.congestionController || 'bbr'}",
    "alpn": ["h3", "tuic"],
    "cert_path": "${config.certFile}",
    "key_path": "${config.keyFile}"
  },
  "log": {
    "level": "info"
  }
}
    `;
  }

  // 生成客户端配置
  static generateClientConfig(config: TUICConfig): string {
    return `
{
  "client": {
    "server": "${config.serverAddress}",
    "server_port": ${config.serverPort},
    "uuid": "${config.uuid}",
    "password": "${config.password}",
    "congestion_control": "${config.congestionController}",
    "udp_relay_mode": "${config.udpRelayMode}",
    "zero_rtt_handshake": ${config.zeroRttHandshake},
    "alpn": ["h3", "tuic"]
  },
  "local": {
    "socks5": {
      "listen": "127.0.0.1:1080"
    },
    "http": {
      "listen": "127.0.0.1:8080"
    }
  },
  "log": {
    "level": "info"
  }
}
    `;
  }

  // 生成分享链接
  static generateShareLink(config: TUICConfig & { name: string }): string {
    const params = new URLSearchParams({
      congestion_control: config.congestionController,
      udp_relay_mode: config.udpRelayMode,
      zero_rtt_handshake: config.zeroRttHandshake ? 'true' : 'false',
      alpn: 'h3,tuic',
    });
    
    return `tuic://${config.uuid}:${config.password}@${config.serverAddress}:${config.serverPort}?${params.toString()}#${encodeURIComponent(config.name)}`;
  }

  // 生成 SingBox 入站配置
  static generateSingBoxInbound(config: {
    port: number;
    users: { uuid: string; password: string }[];
    certFile: string;
    keyFile: string;
  }): any {
    return {
      type: 'tuic',
      tag: 'tuic-in',
      listen: '::',
      listen_port: config.port,
      users: config.users.map(u => ({
        uuid: u.uuid,
        password: u.password,
      })),
      congestion_control: 'bbr',
      alpn: ['h3', 'tuic'],
      tls: {
        enabled: true,
        certificate_path: config.certFile,
        key_path: config.keyFile,
      },
    };
  }

  // 生成 SingBox 出站配置
  static generateSingBoxOutbound(config: TUICConfig): any {
    return {
      type: 'tuic',
      tag: 'tuic-out',
      server: config.serverAddress,
      server_port: config.serverPort,
      uuid: config.uuid,
      password: config.password,
      congestion_control: config.congestionController,
      udp_relay_mode: config.udpRelayMode,
      zero_rtt_handshake: config.zeroRttHandshake,
      alpn: ['h3', 'tuic'],
      tls: {
        enabled: true,
        server_name: config.serverAddress,
        insecure: false,
      },
    };
  }

  // 比较协议性能
  static comparePerformance(): {
    protocol: string;
    latency: string;
    throughput: string;
    features: string[];
  }[] {
    return [
      {
        protocol: 'TUIC',
        latency: '极低',
        throughput: '极高',
        features: ['0-RTT', '原生 UDP', '多路复用', '连接迁移'],
      },
      {
        protocol: 'Hysteria2',
        latency: '低',
        throughput: '极高',
        features: ['带宽控制', '原生 UDP', '伪装'],
      },
      {
        protocol: 'Reality',
        latency: '低',
        throughput: '高',
        features: ['抗封锁', 'TLS 伪装', '流量特征隐藏'],
      },
      {
        protocol: 'VLESS',
        latency: '中',
        throughput: '高',
        features: ['轻量', '多传输', 'XTLS'],
      },
    ];
  }
}

import crypto from 'crypto';