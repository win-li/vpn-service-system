import crypto from 'crypto';

// WireGuard 配置生成器
export class WireGuardGenerator {
  // 生成私钥
  static generatePrivateKey(): string {
    const privateKey = crypto.randomBytes(32);
    privateKey[0] &= 248;
    privateKey[31] &= 127;
    privateKey[31] |= 64;
    return this.base64Encode(privateKey);
  }

  // 生成公钥
  static generatePublicKey(privateKey: string): string {
    // 简化版本，实际需要 curve25519 计算
    // 这里用随机生成模拟
    return this.base64Encode(crypto.randomBytes(32));
  }

  // 生成预共享密钥
  static generatePresharedKey(): string {
    return this.base64Encode(crypto.randomBytes(32));
  }

  // 生成服务端配置
  static generateServerConfig(options: {
    privateKey: string;
    address: string;
    port: number;
    peers: Array<{ publicKey: string; allowedIPs: string }>;
  }): string {
    const { privateKey, address, port, peers } = options;
    
    let config = `[Interface]
PrivateKey = ${privateKey}
Address = ${address}
ListenPort = ${port}
PostUp = iptables -A FORWARD -i wg0 -j ACCEPT; iptables -t nat -A POSTROUTING -o eth0 -j MASQUERADE
PostDown = iptables -D FORWARD -i wg0 -j ACCEPT; iptables -t nat -D POSTROUTING -o eth0 -j MASQUERADE

`;

    for (const peer of peers) {
      config += `[Peer]
PublicKey = ${peer.publicKey}
AllowedIPs = ${peer.allowedIPs}

`;
    }

    return config;
  }

  // 生成客户端配置
  static generateClientConfig(options: {
    privateKey: string;
    address: string;
    serverPublicKey: string;
    endpoint: string;
    allowedIPs?: string;
  }): string {
    const { privateKey, address, serverPublicKey, endpoint, allowedIPs = '0.0.0.0/0' } = options;
    
    return `[Interface]
PrivateKey = ${privateKey}
Address = ${address}
DNS = 8.8.8.8, 8.8.4.4

[Peer]
PublicKey = ${serverPublicKey}
Endpoint = ${endpoint}
AllowedIPs = ${allowedIPs}
PersistentKeepalive = 25`;
  }

  private static base64Encode(buffer: Buffer): string {
    return buffer.toString('base64');
  }
}

// V2Ray/XRay 配置生成器
export class V2RayGenerator {
  // 生成 UUID
  static generateUUID(): string {
    return crypto.randomUUID();
  }

  // 生成服务端配置
  static generateServerConfig(options: {
    uuid: string;
    port: number;
    alterId?: number;
  }): object {
    const { uuid, port, alterId = 0 } = options;
    
    return {
      log: {
        loglevel: 'warning',
      },
      inbounds: [
        {
          port,
          protocol: 'vmess',
          settings: {
            clients: [
              {
                id: uuid,
                alterId,
              },
            ],
          },
          streamSettings: {
            network: 'tcp',
            security: 'tls',
            tlsSettings: {
              certificates: [
                {
                  certificateFile: '/etc/v2ray/cert.pem',
                  keyFile: '/etc/v2ray/key.pem',
                },
              ],
            },
          },
        },
      ],
      outbounds: [
        {
          protocol: 'freedom',
          settings: {},
        },
      ],
    };
  }

  // 生成客户端配置
  static generateClientConfig(options: {
    uuid: string;
    server: string;
    port: number;
    alterId?: number;
    security?: string;
  }): object {
    const { uuid, server, port, alterId = 0, security = 'tls' } = options;
    
    return {
      log: {
        loglevel: 'warning',
      },
      inbounds: [
        {
          port: 1080,
          protocol: 'socks',
          settings: {
            auth: 'noauth',
            udp: true,
          },
        },
        {
          port: 1081,
          protocol: 'http',
        },
      ],
      outbounds: [
        {
          protocol: 'vmess',
          settings: {
            vnext: [
              {
                address: server,
                port,
                users: [
                  {
                    id: uuid,
                    alterId,
                    security: 'auto',
                  },
                ],
              },
            ],
          },
          streamSettings: {
            network: 'tcp',
            security,
            tlsSettings: security === 'tls' ? {} : undefined,
          },
        },
      ],
    };
  }
}

// Shadowsocks 配置生成器
export class ShadowsocksGenerator {
  // 生成密码
  static generatePassword(length: number = 16): string {
    return crypto.randomBytes(length).toString('base64').slice(0, length);
  }

  // 生成服务端配置
  static generateServerConfig(options: {
    password: string;
    port: number;
    method?: string;
  }): object {
    const { password, port, method = 'aes-256-gcm' } = options;
    
    return {
      server: '0.0.0.0',
      server_port: port,
      password,
      method,
      timeout: 300,
    };
  }

  // 生成客户端配置
  static generateClientConfig(options: {
    server: string;
    port: number;
    password: string;
    method?: string;
  }): object {
    const { server, port, password, method = 'aes-256-gcm' } = options;
    
    return {
      server,
      server_port: port,
      local_address: '127.0.0.1',
      local_port: 1080,
      password,
      method,
      timeout: 300,
    };
  }
}

// L2TP 配置生成器
export class L2TPGenerator {
  // 生成预共享密钥
  static generatePSK(): string {
    return crypto.randomBytes(16).toString('hex');
  }

  // 生成服务端配置
  static generateServerConfig(options: {
    ipRange: string;
    psk: string;
  }): string {
    const { ipRange, psk } = options;
    
    return `# /etc/ipsec.conf
config setup
  virtual_private=%v4:10.0.0.0/8,%v4:192.168.0.0/16,%v4:172.16.0.0/12
  nat_traversal=yes
  protostack=netkey
  plutoopts="--interface=eth0"

conn L2TP-PSK-NAT
  rightsubnet=vhost:%priv
  also=L2TP-PSK-noNAT

conn L2TP-PSK-noNAT
  authby=secret
  pfs=no
  auto=add
  keyingtries=3
  rekey=no
  ikelifetime=8h
  keylife=1h
  type=transport
  left=%defaultroute
  leftprotoport=17/1701
  right=%any
  rightprotoport=17/%any

# /etc/ipsec.secrets
: PSK "${psk}"
`;
  }

  // 生成客户端配置信息
  static generateClientConfig(options: {
    server: string;
    psk: string;
    username: string;
    password: string;
  }): object {
    const { server, psk, username, password } = options;
    
    return {
      type: 'L2TP/IPSec PSK',
      server,
      psk,
      username,
      password,
    };
  }
}

// 统一的配置生成接口
export class VPNConfigGenerator {
  static wireguard = WireGuardGenerator;
  static v2ray = V2RayGenerator;
  static shadowsocks = ShadowsocksGenerator;
  static l2tp = L2TPGenerator;

  // 根据协议生成用户配置
  static generateUserConfig(protocol: string, userId: string, node: any): any {
    switch (protocol) {
      case 'wireguard': {
        const privateKey = WireGuardGenerator.generatePrivateKey();
        const publicKey = WireGuardGenerator.generatePublicKey(privateKey);
        const address = `10.10.0.${parseInt(userId.slice(0, 2), 16) % 254 + 1}/32`;
        
        return {
          protocol: 'wireguard',
          privateKey,
          publicKey,
          address,
          config: WireGuardGenerator.generateClientConfig({
            privateKey,
            address,
            serverPublicKey: node.config?.publicKey || '',
            endpoint: `${node.host}:${node.port}`,
          }),
        };
      }
      
      case 'v2ray': {
        const uuid = V2RayGenerator.generateUUID();
        
        return {
          protocol: 'v2ray',
          uuid,
          config: V2RayGenerator.generateClientConfig({
            uuid,
            server: node.host,
            port: node.port,
          }),
        };
      }
      
      case 'shadowsocks': {
        const password = ShadowsocksGenerator.generatePassword();
        
        return {
          protocol: 'shadowsocks',
          password,
          config: ShadowsocksGenerator.generateClientConfig({
            server: node.host,
            port: node.port,
            password,
          }),
        };
      }
      
      case 'l2tp': {
        const psk = L2TPGenerator.generatePSK();
        const password = ShadowsocksGenerator.generatePassword(8);
        
        return {
          protocol: 'l2tp',
          psk,
          password,
          config: L2TPGenerator.generateClientConfig({
            server: node.host,
            psk,
            username: userId.slice(0, 8),
            password,
          }),
        };
      }
      
      default:
        throw new Error(`不支持的协议: ${protocol}`);
    }
  }
}