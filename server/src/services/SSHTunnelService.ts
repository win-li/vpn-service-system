// SSH 隧道服务
// 支持 SSH 作为代理协议

import { exec, spawn } from 'child_process';
import { promisify } from 'util';
import crypto from 'crypto';

const execAsync = promisify(exec);

export interface SSHTunnelConfig {
  host: string;
  port: number;
  username: string;
  password?: string;
  privateKey?: string;
  localPort: number;
  remoteHost: string;
  remotePort: number;
}

export class SSHTunnelService {
  // 生成 SSH 密钥对
  static async generateKeyPair(comment: string = 'vpn-ssh'): Promise<{
    publicKey: string;
    privateKey: string;
  }> {
    const { stdout: privateKey } = await execAsync(
      `ssh-keygen -t ed25519 -f /tmp/ssh_key -N "" -C "${comment}" -q && cat /tmp/ssh_key`
    );
    const { stdout: publicKey } = await execAsync('cat /tmp/ssh_key.pub');
    
    // 清理临时文件
    await execAsync('rm -f /tmp/ssh_key /tmp/ssh_key.pub');
    
    return { publicKey, privateKey };
  }

  // 生成服务端 SSH 配置
  static generateServerConfig(config: {
    port: number;
    allowedUsers: string[];
    passwordAuth?: boolean;
    publicKeyAuth?: boolean;
  }): string {
    return `
# VPN SSH Server Configuration
Port ${config.port}
ListenAddress 0.0.0.0

# 认证配置
PasswordAuthentication ${config.passwordAuth ? 'yes' : 'no'}
PubkeyAuthentication ${config.publicKeyAuth ? 'yes' : 'no'}
PermitRootLogin no
ChallengeResponseAuthentication no

# 允许的用户
AllowUsers ${config.allowedUsers.join(' ')}

# 安全配置
X11Forwarding no
PrintMotd no
AcceptEnv LANG LC_*

# 保持连接
ClientAliveInterval 60
ClientAliveCountMax 3

# 子系统
Subsystem sftp /usr/lib/openssh/sftp-server
    `;
  }

  // 创建 SSH 隧道
  static async createTunnel(config: SSHTunnelConfig): Promise<{
    success: boolean;
    pid?: number;
    error?: string;
  }> {
    try {
      const args = [
        '-N',  // 不执行远程命令
        '-L', `${config.localPort}:${config.remoteHost}:${config.remotePort}`,
        '-p', config.port.toString(),
        `${config.username}@${config.host}`,
      ];

      if (config.privateKey) {
        // 写入临时密钥文件
        const keyFile = `/tmp/ssh_key_${Date.now()}`;
        await execAsync(`echo '${config.privateKey}' > ${keyFile} && chmod 600 ${keyFile}`);
        args.unshift('-i', keyFile);
      }

      const process = spawn('ssh', args, {
        detached: true,
        stdio: 'ignore',
      });

      process.unref();

      return { success: true, pid: process.pid };
    } catch (error) {
      return { success: false, error: String(error) };
    }
  }

  // 生成 SingBox SSH 入站配置
  static generateSingBoxInbound(config: {
    port: number;
    users: { username: string; password: string }[];
  }): any {
    return {
      type: 'ssh',
      tag: 'ssh-in',
      listen: '::',
      listen_port: config.port,
      users: config.users.map(user => ({
        username: user.username,
        password: user.password,
      })),
    };
  }

  // 生成 SingBox SSH 出站配置
  static generateSingBoxOutbound(config: {
    server: string;
    port: number;
    username: string;
    password?: string;
    privateKey?: string;
  }): any {
    return {
      type: 'ssh',
      tag: 'ssh-out',
      server: config.server,
      server_port: config.port,
      user: config.username,
      password: config.password,
      private_key: config.privateKey,
    };
  }

  // 生成客户端配置脚本
  static generateClientScript(config: SSHTunnelConfig): string {
    return `#!/bin/bash
# SSH 隧道客户端脚本

HOST="${config.host}"
PORT="${config.port}"
USER="${config.username}"
LOCAL_PORT="${config.localPort}"
REMOTE_HOST="${config.remoteHost}"
REMOTE_PORT="${config.remotePort}"

# 创建 SSH 隧道
ssh -N -L $LOCAL_PORT:$REMOTE_HOST:$REMOTE_PORT -p $PORT $USER@$HOST

# 使用说明:
# 1. 保存此脚本为 ssh-tunnel.sh
# 2. chmod +x ssh-tunnel.sh
# 3. ./ssh-tunnel.sh
# 4. 访问 localhost:$LOCAL_PORT 即可使用代理
    `;
  }

  // 检查 SSH 服务状态
  static async checkSSHService(): Promise<{
    installed: boolean;
    running: boolean;
    version?: string;
  }> {
    try {
      const { stdout } = await execAsync('sshd -V 2>&1 || echo "not installed"');
      const installed = !stdout.includes('not installed');
      
      let running = false;
      if (installed) {
        const { stdout: pidOut } = await execAsync('pgrep sshd || echo ""');
        running = pidOut.trim() !== '';
      }

      const version = installed ? stdout.split(',')[0].replace('OpenSSH_', '') : undefined;

      return { installed, running, version };
    } catch (error) {
      return { installed: false, running: false };
    }
  }

  // 添加 SSH 用户
  static async addSSHUser(username: string, password: string): Promise<boolean> {
    try {
      // 创建用户
      await execAsync(`useradd -m -s /bin/false ${username} 2>/dev/null || true`);
      
      // 设置密码
      await execAsync(`echo "${username}:${password}" | chpasswd`);
      
      return true;
    } catch (error) {
      return false;
    }
  }

  // 添加公钥授权
  static async authorizePublicKey(username: string, publicKey: string): Promise<boolean> {
    try {
      const sshDir = `/home/${username}/.ssh`;
      const authorizedKeys = `${sshDir}/authorized_keys`;
      
      await execAsync(`mkdir -p ${sshDir}`);
      await execAsync(`echo "${publicKey}" >> ${authorizedKeys}`);
      await execAsync(`chown -R ${username}:${username} ${sshDir}`);
      await execAsync(`chmod 700 ${sshDir}`);
      await execAsync(`chmod 600 ${authorizedKeys}`);
      
      return true;
    } catch (error) {
      return false;
    }
  }
}