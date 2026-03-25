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
      if (verbose) console.log(`🔧 ${command.substring(0, 50)}...`);
      conn.exec(command, (err, stream) => {
        if (err) return reject(err);
        let output = '';
        stream.on('data', (data) => { output += data; });
        stream.stderr.on('data', (data) => { output += data; });
        stream.on('close', () => {
          conn.end();
          resolve(output);
        });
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
  console.log('🚀 VPN 项目部署');
  console.log('='.repeat(50));
  
  try {
    // 1. 在服务器创建目录
    console.log('\n📁 创建服务器目录...');
    await runCommand('mkdir -p ~/vpn/server/src/{models,controllers,services,routes,middleware}');
    await runCommand('mkdir -p ~/vpn/server/src/database');
    
    // 2. 上传 package.json
    console.log('\n📦 上传配置文件...');
    await uploadFile(
      path.join(__dirname, 'server/package.json'),
      '/home/ubuntu/vpn/server/package.json'
    );
    await uploadFile(
      path.join(__dirname, 'server/tsconfig.json'),
      '/home/ubuntu/vpn/server/tsconfig.json'
    );
    
    // 3. 上传源代码
    console.log('\n📝 上传源代码...');
    const srcDir = path.join(__dirname, 'server/src');
    const files = [
      'index.ts',
      'models/User.ts',
      'models/Node.ts',
      'models/Package.ts',
      'models/Ticket.ts',
      'controllers/AuthController.ts',
      'controllers/NodeController.ts',
      'controllers/PackageController.ts',
      'controllers/VPNController.ts',
      'controllers/TicketController.ts',
      'controllers/PaymentController.ts',
      'services/AuthService.ts',
      'services/VPNConfigGenerator.ts',
      'services/AlertService.ts',
      'services/PaymentService.ts',
      'services/UserLimitService.ts',
      'services/CouponService.ts',
      'services/AnalyticsService.ts',
      'services/RealityGenerator.ts',
      'services/MultiCoreService.ts',
      'services/SmartRoutingService.ts',
      'services/TelegramBotService.ts',
      'services/CDNService.ts',
      'services/Hysteria2Generator.ts',
      'services/DomainFrontingService.ts',
      'services/SSHTunnelService.ts',
      'services/TUICGenerator.ts',
      'services/DataLinkageService.ts',
      'services/RealtimeService.ts',
      'services/ReportExportService.ts',
      'services/DashboardService.ts',
      'services/ComparisonService.ts',
      'services/AlertRuleService.ts',
      'middleware/auth.ts',
      'routes/auth.ts',
      'routes/nodes.ts',
      'routes/orders.ts',
      'routes/vpn.ts',
      'routes/tickets.ts',
      'routes/payment.ts',
      'routes/coupons.ts',
      'routes/audit-logs.ts',
      'routes/analytics.ts',
      'database/init.sql',
    ];
    
    for (const file of files) {
      const localPath = path.join(srcDir, file);
      if (fs.existsSync(localPath)) {
        const remotePath = `/home/ubuntu/vpn/server/src/${file}`;
        console.log(`  ↑ ${file}`);
        await uploadFile(localPath, remotePath);
      }
    }
    
    // 4. 安装依赖
    console.log('\n📦 安装依赖...');
    await runCommand('cd ~/vpn/server && npm install');
    
    // 5. 构建
    console.log('\n🔨 构建项目...');
    await runCommand('cd ~/vpn/server && npm run build');
    
    // 6. 初始化数据库
    console.log('\n🗄️ 初始化数据库...');
    await runCommand('sudo -u postgres psql -d vpn -f /home/ubuntu/vpn/server/src/database/init.sql 2>&1 || echo "数据库可能已初始化"');
    
    // 7. 启动服务
    console.log('\n🚀 启动服务...');
    await runCommand('cd ~/vpn/server && pm2 delete vpn-server 2>/dev/null || true');
    await runCommand('cd ~/vpn/server && pm2 start npm --name vpn-server -- run start');
    await runCommand('pm2 save');
    
    // 8. 显示状态
    console.log('\n' + '='.repeat(50));
    console.log('📊 部署状态:');
    console.log('='.repeat(50));
    
    const status = await runCommand('pm2 list', false);
    console.log(status);
    
    console.log('\n✅ 部署完成！');
    console.log('\n📍 API 地址: http://154.81.15.46:3000');
    console.log('📍 健康检查: http://154.81.15.46:3000/health');
    
  } catch (error) {
    console.error('\n❌ 部署错误:', error.message);
  }
}

deploy();