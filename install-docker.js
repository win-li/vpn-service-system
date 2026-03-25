const { Client } = require('ssh2');

const config = {
  host: '154.81.15.46',
  port: 22,
  username: 'ubuntu',
  password: 'User@123',
  readyTimeout: 30000,
};

function runCommand(command, verbose = true) {
  return new Promise((resolve, reject) => {
    const conn = new Client();
    conn.on('ready', () => {
      if (verbose) console.log(`\n🔧 ${command.substring(0, 50)}...`);
      conn.exec(command, (err, stream) => {
        if (err) return reject(err);
        let output = '';
        stream.on('data', (data) => { 
          const str = data.toString();
          output += str;
          if (verbose && str.trim()) process.stdout.write(str);
        });
        stream.stderr.on('data', (data) => { 
          const str = data.toString();
          output += str;
          if (verbose && str.trim()) process.stdout.write(str);
        });
        stream.on('close', () => {
          conn.end();
          resolve(output);
        });
      });
    }).on('error', reject).connect(config);
  });
}

async function installDocker() {
  console.log('🐳 Docker 安装脚本');
  console.log('='.repeat(50));
  
  try {
    // 清理旧的
    console.log('\n📦 清理旧版本...');
    await runCommand('sudo apt-get remove -y docker docker-engine docker.io containerd runc 2>/dev/null || true');
    await runCommand('sudo rm -rf /var/lib/docker');
    await runCommand('sudo rm -rf /var/lib/containerd');
    
    // 创建目录
    console.log('\n📁 创建必要目录...');
    await runCommand('sudo mkdir -p /etc/apt/keyrings');
    await runCommand('sudo mkdir -p /etc/apt/sources.list.d');
    
    // 添加 Docker 官方 GPG key
    console.log('\n🔑 添加 GPG key...');
    await runCommand('curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg');
    await runCommand('sudo chmod a+r /etc/apt/keyrings/docker.gpg');
    
    // 添加 Docker 源
    console.log('\n📝 添加 Docker 源...');
    await runCommand('echo "deb [arch=amd64 signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu jammy stable" | sudo tee /etc/apt/sources.list.d/docker.list');
    
    // 更新并安装
    console.log('\n📦 安装 Docker...');
    await runCommand('sudo apt-get update');
    await runCommand('sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin');
    
    // 启动 Docker
    console.log('\n🚀 启动 Docker...');
    await runCommand('sudo systemctl daemon-reload');
    await runCommand('sudo systemctl start docker');
    await runCommand('sudo systemctl enable docker');
    
    // 添加用户到 docker 组
    await runCommand('sudo groupadd docker 2>/dev/null || true');
    await runCommand('sudo usermod -aG docker ubuntu');
    
    // 测试
    console.log('\n✅ 测试 Docker...');
    const version = await runCommand('docker --version', false);
    const test = await runCommand('sudo docker run --rm hello-world', false);
    
    console.log('\n' + '='.repeat(50));
    console.log('📊 Docker 状态:');
    console.log('='.repeat(50));
    console.log(`🐳 ${version.trim()}`);
    
    if (test.includes('Hello from Docker')) {
      console.log('✅ Docker 运行正常！');
    }
    
  } catch (error) {
    console.error('\n❌ 错误:', error.message);
  }
}

installDocker();