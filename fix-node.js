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

async function fix() {
  console.log('🔧 修复 Node.js 安装');
  console.log('='.repeat(50));
  
  try {
    // 强制删除旧包
    console.log('\n🗑️ 删除旧版本...');
    await runCommand('sudo dpkg --remove --force-remove-reinstreq nodejs || true');
    await runCommand('sudo dpkg --remove --force-remove-reinstreq libnode72 || true');
    await runCommand('sudo apt-get autoremove -y');
    
    // 清理 dpkg
    await runCommand('sudo dpkg --configure -a');
    
    // 重新安装 Node.js 18
    console.log('\n📦 安装 Node.js 18...');
    await runCommand('sudo apt-get update');
    await runCommand('sudo apt-get install -y nodejs');
    
    // 安装 PM2
    console.log('\n📦 安装 PM2...');
    await runCommand('sudo npm install -g pm2');
    
    // 验证
    console.log('\n✅ 验证安装...');
    const nodeVersion = await runCommand('node --version', false);
    const npmVersion = await runCommand('npm --version', false);
    const pm2Version = await runCommand('pm2 --version', false);
    
    console.log('\n' + '='.repeat(50));
    console.log('📊 版本信息:');
    console.log(`Node.js: ${nodeVersion.trim()}`);
    console.log(`npm: ${npmVersion.trim()}`);
    console.log(`PM2: ${pm2Version.trim()}`);
    console.log('\n✅ 修复完成！');
    
  } catch (error) {
    console.error('\n❌ 错误:', error.message);
  }
}

fix();