const { Client } = require('ssh2');

const config = {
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
      if (verbose) console.log(`\n🔧 执行: ${command.substring(0, 60)}...`);
      conn.exec(command, (err, stream) => {
        if (err) return reject(err);
        let output = '';
        stream.on('data', (data) => { 
          const str = data.toString();
          output += str;
          if (verbose && str.trim()) process.stdout.write(str);
        });
        stream.stderr.on('data', (data) => { 
          const str = data.toString();
          output += str;
          if (verbose && str.trim()) process.stdout.write(str);
        });
        stream.on('close', () => {
          conn.end();
          resolve(output);
        });
      });
    }).on('error', reject).connect(config);
  });
}

async function deploy() {
  console.log('🚀 VPN 服务器部署脚本');
  console.log('='.repeat(50));
  
  try {
    // Step 1: 更新系统
    console.log('\n📦 Step 1: 更新系统...');
    await runCommand('sudo apt-get update -qq');
    
    // Step 2: 安装基础工具
    console.log('\n📦 Step 2: 安装基础工具...');
    await runCommand('sudo apt-get install -y -qq curl wget git unzip');
    
    // Step 3: 安装 Docker
    console.log('\n🐳 Step 3: 安装 Docker...');
    const dockerCheck = await runCommand('which docker', false);
    if (!dockerCheck.trim()) {
      await runCommand('curl -fsSL https://get.docker.com | sudo sh');
      await runCommand('sudo usermod -aG docker ubuntu');
      console.log('✅ Docker 安装完成');
    } else {
      console.log('✅ Docker 已安装');
    }
    
    // Step 4: 安装 Node.js
    console.log('\n📦 Step 4: 安装 Node.js 18...');
    const nodeCheck = await runCommand('which node', false);
    if (!nodeCheck.trim()) {
      await runCommand('curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -');
      await runCommand('sudo apt-get install -y -qq nodejs');
      console.log('✅ Node.js 安装完成');
    } else {
      console.log('✅ Node.js 已安装');
    }
    
    // Step 5: 安装 PostgreSQL
    console.log('\n🐘 Step 5: 安装 PostgreSQL...');
    const pgCheck = await runCommand('which psql', false);
    if (!pgCheck.trim()) {
      await runCommand('sudo apt-get install -y -qq postgresql postgresql-contrib');
      await runCommand('sudo systemctl start postgresql');
      await runCommand('sudo systemctl enable postgresql');
      console.log('✅ PostgreSQL 安装完成');
    } else {
      console.log('✅ PostgreSQL 已安装');
    }
    
    // Step 6: 安装 Redis
    console.log('\n🔴 Step 6: 安装 Redis...');
    const redisCheck = await runCommand('which redis-server', false);
    if (!redisCheck.trim()) {
      await runCommand('sudo apt-get install -y -qq redis-server');
      await runCommand('sudo systemctl start redis-server');
      await runCommand('sudo systemctl enable redis-server');
      console.log('✅ Redis 安装完成');
    } else {
      console.log('✅ Redis 已安装');
    }
    
    // Step 7: 配置防火墙
    console.log('\n🔥 Step 7: 配置防火墙...');
    await runCommand('sudo ufw allow 22/tcp');    // SSH
    await runCommand('sudo ufw allow 80/tcp');    // HTTP
    await runCommand('sudo ufw allow 443/tcp');   // HTTPS
    await runCommand('sudo ufw allow 3000/tcp');  // API
    await runCommand('sudo ufw allow 51820/udp'); // WireGuard
    await runCommand('sudo ufw --force enable');
    console.log('✅ 防火墙配置完成');
    
    // Step 8: 创建项目目录
    console.log('\n📁 Step 8: 创建项目目录...');
    await runCommand('mkdir -p ~/vpn-project');
    
    // 显示最终状态
    console.log('\n' + '='.repeat(50));
    console.log('📊 服务器状态:');
    console.log('='.repeat(50));
    
    const dockerVersion = await runCommand('docker --version', false);
    const nodeVersion = await runCommand('node --version', false);
    const pgVersion = await runCommand('psql --version', false);
    const redisVersion = await runCommand('redis-server --version', false);
    
    console.log(`🐳 Docker: ${dockerVersion.trim()}`);
    console.log(`📦 Node.js: ${nodeVersion.trim()}`);
    console.log(`🐘 PostgreSQL: ${pgVersion.trim()}`);
    console.log(`🔴 Redis: ${redisVersion.trim().split(' ')[0]}`);
    
    console.log('\n✅ 服务器配置完成！');
    console.log('\n📍 访问地址:');
    console.log('   API:  http://154.81.15.46:3000');
    console.log('   HTTP: http://154.81.15.46:80');
    console.log('   HTTPS: https://154.81.15.46:443');
    
  } catch (error) {
    console.error('\n❌ 部署错误:', error.message);
  }
}

deploy();