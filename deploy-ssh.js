const { Client } = require('ssh2');

const config = {
  host: '154.81.15.46',
  port: 22,
  username: 'ubuntu',
  password: 'User@123',
  readyTimeout: 20000,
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

async function main() {
  try {
    console.log('🔌 连接服务器...');
    
    // 测试连接
    const test = await runCommand('echo "连接成功" && uname -a');
    console.log(test);
    
    // 检查系统
    const osInfo = await runCommand('cat /etc/os-release | head -5');
    console.log('\n📦 系统信息:');
    console.log(osInfo);
    
    // 检查是否是 Ubuntu
    if (osInfo.includes('Ubuntu')) {
      console.log('✅ 检测到 Ubuntu 系统');
    }
    
  } catch (error) {
    console.error('❌ 错误:', error.message);
  }
}

main();