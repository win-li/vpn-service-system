const { Client } = require('ssh2');

const config = {
  host: '154.81.15.46',
  port: 22,
  username: 'ubuntu',
  password: 'User@123',
  readyTimeout: 30000,
};

function runCommand(command) {
  return new Promise((resolve, reject) => {
    const conn = new Client();
    conn.on('ready', () => {
      conn.exec(command, (err, stream) => {
        if (err) return reject(err);
        let output = '';
        stream.on('data', (data) => { output += data; process.stdout.write(data); });
        stream.stderr.on('data', (data) => { output += data; process.stdout.write(data); });
        stream.on('close', () => { conn.end(); resolve(output); });
      });
    }).on('error', reject).connect(config);
  });
}

async function check() {
  console.log('🔍 检查管理后台');
  console.log('='.repeat(50));
  
  // 1. 检查服务状态
  console.log('\n📊 PM2 状态:');
  await runCommand('pm2 list --no-color');
  
  // 2. 检查端口
  console.log('\n🔌 端口监听:');
  await runCommand('sudo netstat -tlnp | grep -E "8080|3000"');
  
  // 3. 检查防火墙
  console.log('\n🔥 防火墙状态:');
  await runCommand('sudo ufw status');
  
  // 4. 测试本地访问
  console.log('\n🧪 本地测试:');
  await runCommand('curl -s -o /dev/null -w "%{http_code}" http://localhost:8080');
  
  // 5. 检查日志
  console.log('\n📋 PM2 日志 (最后20行):');
  await runCommand('pm2 logs vpn-admin --lines 20 --nostream');
  
  console.log('\n✅ 检查完成！');
}

check();