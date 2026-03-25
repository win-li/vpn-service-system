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

async function optimize() {
  console.log('⚡ 部署优化');
  console.log('='.repeat(50));
  
  // 1. 配置 PM2 开机自启
  console.log('\n🔄 配置 PM2 开机自启...');
  await runCommand('pm2 startup systemd -u ubuntu --hp /home/ubuntu 2>/dev/null || echo "已配置"');
  await runCommand('pm2 save');
  
  // 2. 配置 PostgreSQL 自动备份
  console.log('\n💾 配置数据库备份...');
  await runCommand('mkdir -p /home/ubuntu/backups');
  await runCommand(`echo '#!/bin/bash
pg_dump -U postgres vpn > /home/ubuntu/backups/vpn_$(date +%Y%m%d).sql
find /home/ubuntu/backups -name "*.sql" -mtime +7 -delete' > /home/ubuntu/backup.sh`);
  await runCommand('chmod +x /home/ubuntu/backup.sh');
  
  // 3. 添加定时任务（每天凌晨3点备份）
  console.log('\n⏰ 配置定时任务...');
  await runCommand(`echo "0 3 * * * /home/ubuntu/backup.sh" | crontab -`);
  
  // 4. 优化系统参数
  console.log('\n⚙️ 优化系统参数...');
  await runCommand('sudo sysctl -w net.core.somaxconn=1024 2>/dev/null || echo "跳过"');
  await runCommand('sudo sysctl -w net.ipv4.tcp_max_syn_backlog=1024 2>/dev/null || echo "跳过"');
  
  // 5. 显示最终状态
  console.log('\n📊 最终状态:');
  await runCommand('pm2 list --no-color');
  
  console.log('\n📅 定时任务:');
  await runCommand('crontab -l');
  
  console.log('\n✅ 部署优化完成！');
}

optimize();