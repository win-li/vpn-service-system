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
        stream.on('close', () => {
          conn.end();
          resolve(output);
        });
      });
    }).on('error', reject).connect(config);
  });
}

async function check() {
  console.log('🔍 检查 Docker 状态...\n');
  
  const version = await runCommand('docker --version');
  const compose = await runCommand('docker compose version');
  const status = await runCommand('sudo systemctl status docker --no-pager | head -10');
  const test = await runCommand('sudo docker run --rm hello-world 2>&1');
  
  console.log('📊 Docker 版本:', version.trim());
  console.log('📊 Docker Compose:', compose.trim());
  console.log('\n📋 服务状态:');
  console.log(status);
  console.log('\n🧪 测试运行:');
  console.log(test.includes('Hello from Docker') ? '✅ Docker 运行正常！' : '❌ Docker 有问题');
}

check();