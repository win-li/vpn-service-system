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
  console.log('🧪 VPN 系统完整测试');
  console.log('='.repeat(50));
  
  // 测试注册
  console.log('\n📝 测试用户注册...');
  const register = await runCommand(`curl -s -X POST http://localhost:3000/api/v1/auth/register \
    -H "Content-Type: application/json" \
    -d '{"email":"test@vpn.com","password":"test123456"}'`);
  console.log('注册结果:', register.substring(0, 100));
  
  // 测试登录
  console.log('\n🔐 测试用户登录...');
  const login = await runCommand(`curl -s -X POST http://localhost:3000/api/v1/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"test@vpn.com","password":"test123456"}'`);
  console.log('登录结果:', login.substring(0, 150));
  
  // 提取 token
  const tokenMatch = login.match(/"token":"([^"]+)"/);
  const token = tokenMatch ? tokenMatch[1] : null;
  
  if (token) {
    // 测试获取用户信息
    console.log('\n👤 测试获取用户信息...');
    const me = await runCommand(`curl -s http://localhost:3000/api/v1/auth/me \
      -H "Authorization: Bearer ${token}"`);
    console.log('用户信息:', me.substring(0, 200));
    
    // 测试获取套餐
    console.log('\n📦 测试获取套餐...');
    const packages = await runCommand(`curl -s http://localhost:3000/api/v1/packages`);
    console.log('套餐列表:', packages.substring(0, 200));
    
    // 测试获取节点
    console.log('\n🌐 测试获取节点...');
    const nodes = await runCommand(`curl -s http://localhost:3000/api/v1/nodes`);
    console.log('节点列表:', nodes.substring(0, 200));
  }
  
  // 测试管理后台
  console.log('\n🖥️ 测试管理后台...');
  const admin = await runCommand('curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/login');
  console.log('管理后台状态码:', admin);
  
  console.log('\n' + '='.repeat(50));
  console.log('✅ 测试完成！');
}

test();