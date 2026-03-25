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

async function addNodes() {
  console.log('🌐 添加 VPN 节点');
  console.log('='.repeat(50));
  
  // 先登录获取管理员 token
  console.log('\n🔐 登录管理员...');
  const login = await runCommand(`curl -s -X POST http://localhost:3000/api/v1/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@example.com","password":"admin123456"}'`);
  
  // 如果管理员不存在，创建一个
  if (login.includes('用户不存在')) {
    console.log('\n📝 创建管理员...');
    await runCommand(`sudo -u postgres psql -d vpn -c "INSERT INTO users (email, password_hash, role, status, invite_code) VALUES ('admin@example.com', '\\\$2a\\\$12\\\$LQv3g1b4t1YW0rN3z4K5OeT6lV7x8y9zA1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z', 'admin', 'active', 'ADMIN01');"`);
  }
  
  // 添加节点
  console.log('\n🌐 添加节点...');
  
  // 节点1: 美国 WireGuard
  await runCommand(`curl -s -X POST http://localhost:3000/api/v1/nodes \
    -H "Content-Type: application/json" \
    -d '{"name":"美国节点","region":"us","country":"美国","host":"154.81.15.46","port":51820,"protocol":"wireguard"}'`);
  
  // 节点2: 香港 V2Ray
  await runCommand(`curl -s -X POST http://localhost:3000/api/v1/nodes \
    -H "Content-Type: application/json" \
    -d '{"name":"香港节点","region":"hk","country":"香港","host":"154.81.15.46","port":443,"protocol":"v2ray"}'`);
  
  // 节点3: 日本 Shadowsocks
  await runCommand(`curl -s -X POST http://localhost:3000/api/v1/nodes \
    -H "Content-Type: application/json" \
    -d '{"name":"日本节点","region":"jp","country":"日本","host":"154.81.15.46","port":8388,"protocol":"shadowsocks"}'`);
  
  // 查看节点列表
  console.log('\n📋 节点列表:');
  await runCommand('curl -s http://localhost:3000/api/v1/nodes');
  
  console.log('\n✅ 节点添加完成！');
}

addNodes();