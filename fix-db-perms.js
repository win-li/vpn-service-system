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
  console.log('🔧 修复数据库权限');
  console.log('='.repeat(50));
  
  // 授权 vpnuser 访问所有表
  console.log('\n📝 授权数据库...');
  await runCommand('sudo -u postgres psql -d vpn -c "GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO vpnuser;"');
  await runCommand('sudo -u postgres psql -d vpn -c "GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO vpnuser;"');
  await runCommand('sudo -u postgres psql -d vpn -c "GRANT ALL PRIVILEGES ON SCHEMA public TO vpnuser;"');
  
  // 测试数据库连接
  console.log('\n🧪 测试数据库连接...');
  await runCommand('PGPASSWORD=vpnpass123 psql -h localhost -U vpnuser -d vpn -c "SELECT COUNT(*) FROM users;"');
  
  // 重启服务
  console.log('\n🔄 重启服务...');
  await runCommand('pm2 restart vpn-server');
  
  await new Promise(r => setTimeout(r, 3000));
  
  // 测试注册
  console.log('\n🧪 测试注册...');
  await runCommand(`curl -s -X POST http://localhost:3000/api/v1/auth/register -H "Content-Type: application/json" -d '{"email":"test@vpn.com","password":"test123456"}'`);
  
  console.log('\n✅ 完成！');
}

fix();