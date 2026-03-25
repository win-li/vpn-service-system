// Reality 协议配置生成器
// Reality 是 VLESS 的最新变体，具有更强的抗封锁能力

export interface RealityConfig {
  serverAddress: string;
  serverPort: number;
  publicKey: string;
  privateKey: string;
  shortId: string;
  sni: string;
  dest: string;
  serverNames: string[];
}

export class RealityGenerator {
  // 生成 Reality 密钥对
  static generateKeyPair(): { publicKey: string; privateKey: string } {
    const crypto = require('crypto');
    
    // 生成 X25519 密钥对
    const { publicKey, privateKey } = crypto.generateKeyPairSync('x25519');
    
    return {
      publicKey: publicKey.export({ type: 'spki', format: 'der' }).toString('base64'),
      privateKey: privateKey.export({ type: 'pkcs8', format: 'der' }).toString('base64'),
    };
  }

  // 生成 Short ID
  static generateShortId(): string {
    const crypto = require('crypto');
    return crypto.randomBytes(8).toString('hex');
  }

  // 生成服务端配置
  static generateServerConfig(config: {
    port: number;
    privateKey: string;
    shortIds: string[];
    dest: string;
    serverNames: string[];
  }): any {
    return {
      inbounds: [{
        tag: 'vless-reality',
        port: config.port,
        listen: '0.0.0.0',
        protocol: 'vless',
        settings: {
          clients: [],
          decryption: 'none',
        },
        streamSettings: {
          network: 'tcp',
          security: 'reality',
          realitySettings: {
            show: false,
            dest: config.dest,
            xver: 0,
            serverNames: config.serverNames,
            privateKey: config.privateKey,
            shortIds: config.shortIds,
          },
        },
        sniffing: {
          enabled: true,
          destOverride: ['http', 'tls'],
        },
      }],
    };
  }

  // 生成客户端配置
  static generateClientConfig(config: {
    serverAddress: string;
    serverPort: number;
    publicKey: string;
    shortId: string;
    sni: string;
    uuid: string;
  }): any {
    return {
      protocol: 'vless',
      settings: {
        vnext: [{
          address: config.serverAddress,
          port: config.serverPort,
          users: [{
            id: config.uuid,
            encryption: 'none',
            flow: 'xtls-rprx-vision',
          }],
        }],
      },
      streamSettings: {
        network: 'tcp',
        security: 'reality',
        realitySettings: {
          show: false,
          fingerprint: 'chrome',
          serverName: config.sni,
          publicKey: config.publicKey,
          shortId: config.shortId,
          spiderX: '',
        },
      },
    };
  }

  // 生成分享链接
  static generateShareLink(config: {
    uuid: string;
    serverAddress: string;
    serverPort: number;
    publicKey: string;
    shortId: string;
    sni: string;
    name: string;
  }): string {
    const params = new URLSearchParams({
      encryption: 'none',
      flow: 'xtls-rprx-vision',
      security: 'reality',
      pbk: config.publicKey,
      sid: config.shortId,
      sni: config.sni,
      fp: 'chrome',
      type: 'tcp',
    });
    
    return `vless://${config.uuid}@${config.serverAddress}:${config.serverPort}?${params.toString()}#${encodeURIComponent(config.name)}`;
  }
}