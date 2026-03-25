import { exec, spawn } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export interface CoreStatus {
  name: string;
  type: 'xray' | 'singbox';
  version: string;
  running: boolean;
  pid?: number;
  uptime?: number;
}

export class MultiCoreService {
  // 检查核心状态
  static async checkCoreStatus(coreType: 'xray' | 'singbox'): Promise<CoreStatus> {
    try {
      if (coreType === 'xray') {
        const { stdout } = await execAsync('xray version 2>/dev/null || echo "not installed"');
        const installed = !stdout.includes('not installed');
        const version = installed ? stdout.split('\n')[0].split(' ')[1] : 'N/A';
        
        // 检查进程
        const { stdout: pidOut } = await execAsync('pgrep -f xray || echo ""');
        const pid = pidOut.trim() ? parseInt(pidOut.trim()) : undefined;
        
        return {
          name: 'Xray',
          type: 'xray',
          version,
          running: !!pid,
          pid,
        };
      } else {
        const { stdout } = await execAsync('sing-box version 2>/dev/null || echo "not installed"');
        const installed = !stdout.includes('not installed');
        const version = installed ? stdout.split('\n')[0].split(' ')[2] : 'N/A';
        
        const { stdout: pidOut } = await execAsync('pgrep -f sing-box || echo ""');
        const pid = pidOut.trim() ? parseInt(pidOut.trim()) : undefined;
        
        return {
          name: 'SingBox',
          type: 'singbox',
          version,
          running: !!pid,
          pid,
        };
      }
    } catch (error) {
      return {
        name: coreType === 'xray' ? 'Xray' : 'SingBox',
        type: coreType,
        version: 'N/A',
        running: false,
      };
    }
  }

  // 安装 Xray 核心
  static async installXray(): Promise<{ success: boolean; message: string }> {
    try {
      // 下载安装脚本
      await execAsync('bash -c "$(curl -L https://github.com/XTLS/Xray-install/raw/main/install-release.sh)" @ install');
      return { success: true, message: 'Xray 安装成功' };
    } catch (error) {
      return { success: false, message: `Xray 安装失败: ${error}` };
    }
  }

  // 安装 SingBox 核心
  static async installSingBox(): Promise<{ success: boolean; message: string }> {
    try {
      const arch = process.arch === 'x64' ? 'amd64' : 'arm64';
      const version = '1.8.0';
      const url = `https://github.com/SagerNet/sing-box/releases/download/v${version}/sing-box-${version}-linux-${arch}.tar.gz`;
      
      await execAsync(`curl -Lo /tmp/sing-box.tar.gz ${url}`);
      await execAsync('tar -xzf /tmp/sing-box.tar.gz -C /tmp');
      await execAsync('mv /tmp/sing-box-*/sing-box /usr/local/bin/');
      await execAsync('chmod +x /usr/local/bin/sing-box');
      
      return { success: true, message: 'SingBox 安装成功' };
    } catch (error) {
      return { success: false, message: `SingBox 安装失败: ${error}` };
    }
  }

  // 生成 Xray 配置
  static generateXrayConfig(nodes: any[]): any {
    const inbounds: any[] = [];
    const outbounds: any[] = [{
      tag: 'direct',
      protocol: 'freedom',
    }];
    const routing = {
      domainStrategy: 'IPIfNonMatch',
      rules: [],
    };

    nodes.forEach((node, index) => {
      if (node.protocol === 'vless' || node.protocol === 'vmess') {
        inbounds.push({
          tag: `inbound-${index}`,
          port: node.port,
          listen: '0.0.0.0',
          protocol: node.protocol,
          settings: {
            clients: [],
            decryption: 'none',
          },
          streamSettings: {
            network: 'tcp',
            security: 'tls',
            tlsSettings: {
              certificates: [{
                certificateFile: '/etc/xray/cert.pem',
                keyFile: '/etc/xray/key.pem',
              }],
            },
          },
        });
      }
    });

    return { inbounds, outbounds, routing };
  }

  // 生成 SingBox 配置
  static generateSingBoxConfig(nodes: any[]): any {
    const inbounds: any[] = [];
    const outbounds: any[] = [{
      type: 'direct',
      tag: 'direct',
    }];

    nodes.forEach((node, index) => {
      if (node.protocol === 'shadowsocks') {
        inbounds.push({
          type: 'shadowsocks',
          tag: `inbound-${index}`,
          listen: '::',
          listen_port: node.port,
          method: node.method || 'aes-256-gcm',
          password: node.password,
        });
      } else if (node.protocol === 'trojan') {
        inbounds.push({
          type: 'trojan',
          tag: `inbound-${index}`,
          listen: '::',
          listen_port: node.port,
          users: [],
          tls: {
            certificate_path: '/etc/sing-box/cert.pem',
            key_path: '/etc/sing-box/key.pem',
          },
        });
      }
    });

    return {
      log: { level: 'info' },
      inbounds,
      outbounds,
    };
  }

  // 启动核心
  static async startCore(
    coreType: 'xray' | 'singbox',
    configPath: string
  ): Promise<{ success: boolean; pid?: number }> {
    try {
      const command = coreType === 'xray' 
        ? `xray run -config ${configPath}`
        : `sing-box run -c ${configPath}`;
      
      const process = spawn(command, [], {
        detached: true,
        stdio: 'ignore',
      });
      
      process.unref();
      
      return { success: true, pid: process.pid };
    } catch (error) {
      return { success: false };
    }
  }

  // 停止核心
  static async stopCore(coreType: 'xray' | 'singbox'): Promise<boolean> {
    try {
      const processName = coreType === 'xray' ? 'xray' : 'sing-box';
      await execAsync(`pkill -f ${processName}`);
      return true;
    } catch (error) {
      return false;
    }
  }

  // 重载配置
  static async reloadConfig(coreType: 'xray' | 'singbox'): Promise<boolean> {
    try {
      const processName = coreType === 'xray' ? 'xray' : 'sing-box';
      await execAsync(`pkill -HUP -f ${processName}`);
      return true;
    } catch (error) {
      return false;
    }
  }
}