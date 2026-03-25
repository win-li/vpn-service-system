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
        stream.on('data', (data) => { 
          output += data;
          process.stdout.write(data);
        });
        stream.stderr.on('data', (data) => { 
          output += data;
          process.stdout.write(data);
        });
        stream.on('close', () => {
          conn.end();
          resolve(output);
        });
      });
    }).on('error', reject).connect(config);
  });
}

async function setup() {
  console.log('📦 安装 PM2 和升级 Node.js');
  console.log('='.repeat(50));
  
  try {
    // 安装 n (Node.js 版本管理器)
    console.log('\n📦 安装 n...');
    await runCommand('sudo npm install -g n');
    
    // 升级到 Node.js 18
    console.log('\n📦 升级 Node.js...');
    await runCommand('sudo n 18');
    
    // 安装 PM2
    console.log('\n📦 安装 PM2...');
    await runCommand('sudo npm install -g pm2');
    
    // 验证
    console.log('\n✅ 验证安装...');
    const nodeVersion = await runCommand('node --version');
    const pm2Version = await runCommand('pm2 --version');
    
    console.log('\n' + '='.repeat(50));
    console.log('📊 版本信息:');
    console.log(`Node.js: ${nodeVersion.trim()}`);
    console.log(`PM2: ${pm2Version.trim()}`);
    console.log('\n✅ 安装完成！');
    
  } catch (error) {
    console.error('\n❌ 错误:', error.message);
  }
}

setup();