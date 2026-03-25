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
      console.log(`🔧 ${command.substring(0, 60)}...`);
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

async function fix() {
  console.log('🔧 修复服务配置');
  console.log('='.repeat(50));
  
  // 设置环境变量
  console.log('\n📝 设置环境变量...');
  await runCommand('echo "DATABASE_URL=postgresql://vpnuser:vpnpass123@localhost:5432/vpn" > /home/ubuntu/vpn/server/.env');
  await runCommand('echo "JWT_SECRET=vpn-secret-key-2026" >> /home/ubuntu/vpn/server/.env');
  await runCommand('echo "REDIS_URL=redis://localhost:6379" >> /home/ubuntu/vpn/server/.env');
  
  // 重启服务
  console.log('\n🔄 重启服务...');
  await runCommand('pm2 restart vpn-server');
  
  // 等待服务启动
  await new Promise(r => setTimeout(r, 5000));
  
  // 测试
  console.log('\n🧪 测试 API...');
  const health = await runCommand('curl -s http://localhost:3000/health');
  console.log('健康检查:', health);
  
  const register = await runCommand(`curl -s -X POST http://localhost:3000/api/v1/auth/register -H "Content-Type: application/json" -d '{"email":"test@vpn.com","password":"test123456"}'`);
  console.log('注册结果:', register);
  
  console.log('\n✅ 修复完成！');
}

fix();