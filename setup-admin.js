const { Client } = require('ssh2');
const bcrypt = require('bcryptjs');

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

async function setupAdmin() {
  console.log('🔐 设置管理员账户');
  console.log('='.repeat(50));
  
  // 生成密码哈希 (密码: admin123)
  const passwordHash = await bcrypt.hash('admin123', 12);
  
  // 更新管理员密码
  console.log('\n📝 更新管理员密码...');
  await runCommand(`sudo -u postgres psql -d vpn -c "UPDATE users SET password_hash = '${passwordHash}' WHERE email = 'admin@example.com';"`);
  
  // 如果没有管理员，创建一个
  await runCommand(`sudo -u postgres psql -d vpn -c "INSERT INTO users (email, password_hash, role, status, invite_code, nickname) SELECT 'admin@example.com', '${passwordHash}', 'admin', 'active', 'ADMIN01', '管理员' WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'admin@example.com');"`);
  
  // 查看管理员信息
  console.log('\n📋 管理员账户:');
  await runCommand('sudo -u postgres psql -d vpn -c "SELECT email, role, status FROM users WHERE role = \'admin\';"');
  
  console.log('\n✅ 设置完成！');
  console.log('\n📍 登录信息:');
  console.log('   邮箱: admin@example.com');
  console.log('   密码: admin123');
}

setupAdmin();