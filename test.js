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
        stream.on('data', (data) => { output += data; });
        stream.stderr.on('data', (data) => { output += data; });
        stream.on('close', () => { conn.end(); resolve(output); });
      });
    }).on('error', reject).connect(config);
  });
}

async function test() {
  console.log('🧪 VPN 项目测试');
  console.log('='.repeat(50));
  
  // 1. 测试 API 健康检查
  console.log('\n📍 测试 API...');
  const health = await runCommand('curl -s http://localhost:3000/health');
  console.log('健康检查:', health);
  
  // 2. 测试 API 信息
  const apiInfo = await runCommand('curl -s http://localhost:3000/api/v1');
  console.log('API 信息:', apiInfo.substring(0, 200));
  
  // 3. 测试数据库连接
  console.log('\n📍 测试数据库...');
  const dbTest = await runCommand('sudo -u postgres psql -d vpn -c "SELECT COUNT(*) FROM users;"');
  console.log('用户表:', dbTest);
  
  // 4. 测试 Redis 连接
  console.log('\n📍 测试 Redis...');
  const redisTest = await runCommand('redis-cli ping');
  console.log('Redis:', redisTest);
  
  // 5. 检查服务状态
  console.log('\n📍 服务状态...');
  const pm2Status = await runCommand('pm2 list --no-color');
  console.log(pm2Status);
  
  // 6. 测试管理后台
  console.log('\n📍 测试管理后台...');
  const adminTest = await runCommand('curl -s -o /dev/null -w "%{http_code}" http://localhost:8080');
  console.log('管理后台 HTTP 状态码:', adminTest);
  
  console.log('\n' + '='.repeat(50));
  console.log('✅ 测试完成！');
}

test();