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

async function initDb() {
  console.log('🗄️ 初始化数据库');
  console.log('='.repeat(50));
  
  // 复制文件到 postgres 可访问的位置
  await runCommand('cp /home/ubuntu/vpn/server/src/database/init.sql /tmp/init.sql');
  await runCommand('chmod 644 /tmp/init.sql');
  
  // 执行初始化 SQL
  await runCommand('sudo -u postgres psql -d vpn -f /tmp/init.sql');
  
  console.log('\n✅ 数据库初始化完成！');
}

initDb();