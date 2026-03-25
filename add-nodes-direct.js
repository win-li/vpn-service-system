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
  console.log('🌐 直接添加 VPN 节点');
  console.log('='.repeat(50));
  
  // 直接插入节点
  console.log('\n📝 添加节点...');
  
  await runCommand(`sudo -u postgres psql -d vpn -c "INSERT INTO nodes (name, region, country, host, port, protocol, status, load, online_users) VALUES ('美国节点', 'us', '美国', '154.81.15.46', 51820, 'wireguard', 'active', 10, 0);"`);
  
  await runCommand(`sudo -u postgres psql -d vpn -c "INSERT INTO nodes (name, region, country, host, port, protocol, status, load, online_users) VALUES ('香港节点', 'hk', '香港', '154.81.15.46', 443, 'v2ray', 'active', 25, 0);"`);
  
  await runCommand(`sudo -u postgres psql -d vpn -c "INSERT INTO nodes (name, region, country, host, port, protocol, status, load, online_users) VALUES ('日本节点', 'jp', '日本', '154.81.15.46', 8388, 'shadowsocks', 'active', 15, 0);"`);
  
  await runCommand(`sudo -u postgres psql -d vpn -c "INSERT INTO nodes (name, region, country, host, port, protocol, status, load, online_users) VALUES ('新加坡节点', 'sg', '新加坡', '154.81.15.46', 1701, 'l2tp', 'active', 5, 0);"`);
  
  // 查看节点
  console.log('\n📋 节点列表:');
  await runCommand('curl -s http://localhost:3000/api/v1/nodes');
  
  console.log('\n✅ 完成！');
}

addNodes();