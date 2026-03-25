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

async function fix() {
  console.log('🔐 修复管理员密码');
  console.log('='.repeat(50));
  
  // 删除旧管理员
  console.log('\n🗑️ 删除旧管理员...');
  await runCommand('sudo -u postgres psql -d vpn -c "DELETE FROM users WHERE email = \'admin@example.com\';"');
  
  // 通过 API 注册新管理员
  console.log('\n📝 注册新管理员...');
  const result = await runCommand(`curl -s -X POST http://localhost:3000/api/v1/auth/register \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@example.com","password":"admin123"}'`);
  console.log('注册结果:', result);
  
  // 更新为管理员角色
  console.log('\n👑 设置管理员角色...');
  await runCommand('sudo -u postgres psql -d vpn -c "UPDATE users SET role = \'admin\' WHERE email = \'admin@example.com\';"');
  
  // 测试登录
  console.log('\n🧪 测试登录...');
  const login = await runCommand(`curl -s -X POST http://localhost:3000/api/v1/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@example.com","password":"admin123"}'`);
  console.log('登录结果:', login.substring(0, 100));
  
  console.log('\n✅ 完成！');
}

fix();