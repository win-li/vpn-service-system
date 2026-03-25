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
      console.log(`🔧 ${command}`);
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
  console.log('🔥 开放 8080 端口');
  console.log('='.repeat(50));
  
  // 开放 8080 端口
  await runCommand('sudo ufw allow 8080/tcp');
  
  // 查看防火墙状态
  console.log('\n📋 防火墙规则:');
  await runCommand('sudo ufw status');
  
  // 测试外网访问
  console.log('\n🧪 测试外网访问:');
  await runCommand('curl -s -o /dev/null -w "%{http_code}" http://154.81.15.46:8080');
  
  console.log('\n✅ 修复完成！');
  console.log('\n📍 管理后台地址: http://154.81.15.46:8080');
}

fix();