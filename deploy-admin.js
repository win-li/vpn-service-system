const { Client } = require('ssh2');
const fs = require('fs');
const path = require('path');

const serverConfig = {
  host: '154.81.15.46',
  port: 22,
  username: 'ubuntu',
  password: 'User@123',
  readyTimeout: 30000,
};

function runCommand(command, verbose = true) {
  return new Promise((resolve, reject) => {
    const conn = new Client();
    conn.on('ready', () => {
      if (verbose) console.log(`🔧 ${command.substring(0, 60)}...`);
      conn.exec(command, (err, stream) => {
        if (err) return reject(err);
        let output = '';
        stream.on('data', (data) => { output += data; process.stdout.write(data); });
        stream.stderr.on('data', (data) => { output += data; process.stdout.write(data); });
        stream.on('close', () => { conn.end(); resolve(output); });
      });
    }).on('error', reject).connect(serverConfig);
  });
}

function uploadFile(localPath, remotePath) {
  return new Promise((resolve, reject) => {
    const conn = new Client();
    conn.on('ready', () => {
      conn.sftp((err, sftp) => {
        if (err) return reject(err);
        sftp.fastPut(localPath, remotePath, (err) => {
          if (err) return reject(err);
          conn.end();
          resolve();
        });
      });
    }).on('error', reject).connect(serverConfig);
  });
}

async function deploy() {
  console.log('🖥️ 部署管理后台');
  console.log('='.repeat(50));
  
  try {
    // 1. 创建目录
    console.log('\n📁 创建目录...');
    await runCommand('mkdir -p ~/vpn/admin/src/{app,components,lib}');
    await runCommand('mkdir -p ~/vpn/admin/src/app/{login,dashboard,analytics,users,nodes,orders,coupons,user-limits,audit-logs,recharges}');
    
    // 2. 上传配置文件
    console.log('\n📦 上传配置文件...');
    await uploadFile(path.join(__dirname, 'admin/package.json'), '/home/ubuntu/vpn/admin/package.json');
    await uploadFile(path.join(__dirname, 'admin/tsconfig.json'), '/home/ubuntu/vpn/admin/tsconfig.json');
    await uploadFile(path.join(__dirname, 'admin/next.config.js'), '/home/ubuntu/vpn/admin/next.config.js');
    
    // 3. 上传源代码
    console.log('\n📝 上传源代码...');
    const files = [
      'src/app/layout.tsx',
      'src/app/page.tsx',
      'src/app/globals.css',
      'src/app/login/page.tsx',
      'src/app/dashboard/page.tsx',
      'src/app/dashboard/DashboardContent.tsx',
      'src/app/analytics/page.tsx',
      'src/app/analytics/AnalyticsContent.tsx',
      'src/app/users/page.tsx',
      'src/app/users/UsersContent.tsx',
      'src/app/nodes/page.tsx',
      'src/app/nodes/NodesContent.tsx',
      'src/app/orders/page.tsx',
      'src/app/orders/OrdersContent.tsx',
      'src/app/coupons/page.tsx',
      'src/app/coupons/CouponsContent.tsx',
      'src/app/user-limits/page.tsx',
      'src/app/user-limits/UserLimitsContent.tsx',
      'src/app/audit-logs/page.tsx',
      'src/app/audit-logs/AuditLogsContent.tsx',
      'src/app/recharges/page.tsx',
      'src/app/recharges/RechargesContent.tsx',
      'src/components/Layout.tsx',
      'src/lib/api.ts',
    ];
    
    for (const file of files) {
      const localPath = path.join(__dirname, 'admin', file);
      if (fs.existsSync(localPath)) {
        const remotePath = `/home/ubuntu/vpn/admin/${file}`;
        console.log(`  ↑ ${file}`);
        await uploadFile(localPath, remotePath);
      }
    }
    
    // 4. 安装依赖
    console.log('\n📦 安装依赖...');
    await runCommand('cd ~/vpn/admin && npm install');
    
    // 5. 构建
    console.log('\n🔨 构建项目...');
    await runCommand('cd ~/vpn/admin && npm run build');
    
    // 6. 启动服务
    console.log('\n🚀 启动服务...');
    await runCommand('pm2 delete vpn-admin 2>/dev/null || true');
    await runCommand('cd ~/vpn/admin && pm2 start npm --name vpn-admin -- run start -- -p 8080');
    await runCommand('pm2 save');
    
    // 7. 显示状态
    console.log('\n' + '='.repeat(50));
    const status = await runCommand('pm2 list', false);
    console.log(status);
    
    console.log('\n✅ 管理后台部署完成！');
    console.log('\n📍 访问地址: http://154.81.15.46:8080');
    
  } catch (error) {
    console.error('\n❌ 部署错误:', error.message);
  }
}

deploy();