# 🌐 VPN Service System

一个完整的商业级 VPN 服务管理系统，支持多协议、多平台、商业化运营。

## ✨ 功能特性

### 核心功能
- 🔐 **多协议支持**: WireGuard, V2Ray, Shadowsocks, L2TP
- 👥 **用户管理**: 注册、登录、权限控制、邀请码系统
- 🌐 **节点管理**: 多地区节点、健康检查、负载均衡
- 💰 **财务系统**: 订单管理、支付网关、优惠券系统
- 📊 **数据可视化**: 流量统计、用户分析、运营报表

### 商业功能
- 💳 **支付网关**: 微信支付、支付宝、USDT
- 🎁 **优惠券系统**: 百分比折扣、固定金额、使用限制
- ⚡ **用户限速**: 单用户速度限制、多设备连接限制
- 📝 **工单系统**: 用户支持、问题追踪
- 🔒 **操作日志**: 审计追踪、安全合规

## 🛠️ 技术栈

### 后端
- Node.js + TypeScript
- Express.js
- PostgreSQL
- Redis
- PM2

### 前端
- Next.js 14
- Ant Design
- React Query

## 📦 项目结构

```
vpn/
├── server/           # 后端服务
│   ├── src/
│   │   ├── controllers/   # 控制器
│   │   ├── models/        # 数据模型
│   │   ├── services/      # 业务逻辑
│   │   ├── routes/        # 路由
│   │   ├── middleware/    # 中间件
│   │   └── database/      # 数据库
│   └── package.json
├── admin/            # 管理后台
│   ├── src/
│   │   ├── app/           # 页面
│   │   ├── components/    # 组件
│   │   └── lib/           # 工具库
│   └── package.json
└── docs/             # 文档
```

## 🚀 快速开始

### 环境要求
- Node.js >= 18
- PostgreSQL >= 14
- Redis >= 6

### 安装依赖

```bash
# 后端
cd server
npm install

# 管理后台
cd admin
npm install
```

### 配置环境变量

```bash
# server/.env
DATABASE_URL=postgresql://user:pass@localhost:5432/vpn
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-secret-key

# 支付配置
WECHAT_APP_ID=your-wechat-app-id
WECHAT_MCH_ID=your-wechat-mch-id
ALIPAY_APP_ID=your-alipay-app-id
```

### 初始化数据库

```bash
cd server
psql -d vpn -f src/database/init.sql
```

### 启动服务

```bash
# 后端
cd server
npm run build
pm2 start npm --name vpn-server -- run start

# 管理后台
cd admin
npm run build
pm2 start npm --name vpn-admin -- run start
```

## 📊 管理后台

访问 http://localhost:8080 进入管理后台。

默认管理员账户：
- 邮箱: admin@example.com
- 密码: admin123

### 功能模块
- 📊 仪表盘 - 数据概览、流量趋势
- 👥 用户管理 - 用户列表、状态管理
- ⚙️ 限速设置 - 速度限制、设备限制
- 🌐 节点管理 - VPN 节点配置
- 🛒 订单管理 - 订单列表、状态追踪
- 💰 充值记录 - 支付记录、收入统计
- 🎁 优惠券 - 创建、管理优惠券
- 🔒 操作日志 - 审计追踪

## 🔌 API 文档

### 认证
- `POST /api/v1/auth/register` - 用户注册
- `POST /api/v1/auth/login` - 用户登录
- `GET /api/v1/auth/me` - 获取当前用户

### 节点
- `GET /api/v1/nodes` - 获取节点列表
- `POST /api/v1/nodes` - 创建节点
- `PUT /api/v1/nodes/:id` - 更新节点
- `DELETE /api/v1/nodes/:id` - 删除节点

### 订单
- `GET /api/v1/orders` - 获取订单列表
- `POST /api/v1/orders` - 创建订单
- `PUT /api/v1/orders/:id/pay` - 支付订单

### 支付
- `POST /api/v1/payment/create` - 创建支付
- `GET /api/v1/payment/status/:orderNo` - 查询支付状态

## 📄 License

MIT License

## 👨‍💻 Author

Win Net

## 🤝 Contributing

欢迎提交 Issue 和 Pull Request！