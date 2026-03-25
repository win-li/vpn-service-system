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

async function fix() {
  console.log('🔧 修复服务器配置');
  console.log('='.repeat(50));
  
  try {
    // 安装 ufw 防火墙
    console.log('\n🔥 安装防火墙...');
    await runCommand('sudo apt-get install -y -qq ufw');
    await runCommand('sudo ufw allow 22/tcp');
    await runCommand('sudo ufw allow 80/tcp');
    await runCommand('sudo ufw allow 443/tcp');
    await runCommand('sudo ufw allow 3000/tcp');
    await runCommand('sudo ufw allow 51820/udp');
    await runCommand('sudo ufw --force enable');
    console.log('✅ 防火墙配置完成');
    
    // 重新安装 Docker
    console.log('\n🐳 安装 Docker...');
    await runCommand('sudo apt-get remove -y docker docker-engine docker.io containerd runc 2>/dev/null || true');
    await runCommand('sudo mkdir -p /etc/apt/keyrings');
    await runCommand('curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg');
    await runCommand('echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list');
    await runCommand('sudo apt-get update -qq');
    await runCommand('sudo apt-get install -y docker-ce docker-ce-cli containerd.io');
    await runCommand('sudo systemctl start docker');
    await runCommand('sudo systemctl enable docker');
    await runCommand('sudo usermod -aG docker ubuntu');
    console.log('✅ Docker 安装完成');
    
    // 升级 Node.js 到 18
    console.log('\n📦 升级 Node.js 到 18...');
    await runCommand('curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -');
    await runCommand('sudo apt-get install -y nodejs');
    console.log('✅ Node.js 升级完成');
    
    // 配置 PostgreSQL 数据库
    console.log('\n🐘 配置 PostgreSQL...');
    await runCommand('sudo -u postgres psql -c "CREATE DATABASE vpn;"');
    await runCommand('sudo -u postgres psql -c "CREATE USER vpnuser WITH PASSWORD \'vpnpass123\';"');
    await runCommand('sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE vpn TO vpnuser;"');
    await runCommand('sudo -u postgres psql -d vpn -c "CREATE EXTENSION IF NOT EXISTS \"uuid-ossp\";"');
    console.log('✅ PostgreSQL 配置完成');
    
    // 显示最终状态
    console.log('\n' + '='.repeat(50));
    console.log('📊 最终状态:');
    console.log('='.repeat(50));
    
    const dockerVersion = await runCommand('docker --version', false);
    const nodeVersion = await runCommand('node --version', false);
    const pgVersion = await runCommand('psql --version', false);
    const redisVersion = await runCommand('redis-cli ping', false);
    
    console.log(`🐳 Docker: ${dockerVersion.trim()}`);
    console.log(`📦 Node.js: ${nodeVersion.trim()}`);
    console.log(`🐘 PostgreSQL: ${pgVersion.trim()}`);
    console.log(`🔴 Redis: ${redisVersion.trim()}`);
    
    console.log('\n✅ 所有配置完成！');
    console.log('\n📍 服务器信息:');
    console.log('   IP: 154.81.15.46');
    console.log('   用户: ubuntu');
    console.log('   数据库: vpn (用户: vpnuser, 密码: vpnpass123)');
    
  } catch (error) {
    console.error('\n❌ 错误:', error.message);
  }
}

fix();