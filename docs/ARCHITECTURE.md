# VPN 项目技术架构

## 系统架构图

```
┌─────────────────────────────────────────────────────────────┐
│                        用户端                                │
├──────────┬──────────┬──────────┬──────────┤
│   iOS    │ Android  │ Windows  │  macOS   │
└────┬─────┴────┬─────┴────┬─────┴────┬─────┘
     │          │          │          │
     └──────────┴──────────┴──────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                     API Gateway                              │
│                   (负载均衡 + 认证)                           │
└─────────────────────────────┬───────────────────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        │                     │                     │
        ▼                     ▼                     ▼
┌───────────────┐   ┌───────────────┐   ┌───────────────┐
│  用户服务      │   │  节点服务      │   │  计费服务      │
│  - 注册/登录   │   │  - 节点管理    │   │  - 套餐管理    │
│  - 认证授权    │   │  - 负载均衡    │   │  - 流量统计    │
│  - 用户信息    │   │  - 健康检查    │   │  - 订单处理    │
└───────┬───────┘   └───────┬───────┘   └───────┬───────┘
        │                   │                   │
        └───────────────────┼───────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                      数据层                                  │
├─────────────────┬─────────────────┬─────────────────────────┤
│    PostgreSQL    │      Redis       │     Message Queue      │
│   (主数据库)     │    (缓存/会话)    │      (异步任务)        │
└─────────────────┴─────────────────┴─────────────────────────┘
```

## VPN 节点架构

```
┌─────────────────────────────────────────────────────────────┐
│                     VPN 节点集群                             │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────┐   ┌─────────┐   ┌─────────┐   ┌─────────┐    │
│  │ 国内节点 │   │ 香港节点 │   │ 日本节点 │   │ 美国节点 │    │
│  │ WireGuard│   │ V2Ray   │   │ SS      │   │ L2TP    │    │
│  └─────────┘   └─────────┘   └─────────┘   └─────────┘    │
│                                                             │
│  ┌─────────┐   ┌─────────┐   ┌─────────┐   ┌─────────┐    │
│  │ 新加坡  │   │ 韩国    │   │ 欧洲    │   │ ...     │    │
│  └─────────┘   └─────────┘   └─────────┘   └─────────┘    │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## 技术选型

### 后端服务
| 组件 | 技术选型 | 说明 |
|------|---------|------|
| API 框架 | Go (Gin) / Node.js (NestJS) | 高性能、易维护 |
| VPN 核心 | Go + 各协议库 | WireGuard-Go、v2ray-core 等 |
| 数据库 | PostgreSQL | 主数据存储 |
| 缓存 | Redis | 会话、限流、缓存 |
| 消息队列 | RabbitMQ / Redis Streams | 异步任务处理 |
| 监控 | Prometheus + Grafana | 性能监控 |

### 前端
| 组件 | 技术选型 | 说明 |
|------|---------|------|
| 管理后台 | Next.js + Ant Design | 服务端渲染、UI 组件丰富 |
| 移动端 | React Native / Flutter | 跨平台开发 |
| 桌面端 | Electron | 基于 Web 技术 |

### 基础设施
| 组件 | 技术选型 | 说明 |
|------|---------|------|
| 容器化 | Docker + Docker Compose | 开发环境一致性 |
| 编排 | Kubernetes (可选) | 生产环境扩展 |
| CI/CD | GitHub Actions | 自动化部署 |
| 日志 | ELK Stack / Loki | 日志收集分析 |

## 数据库设计

### 核心表结构

```sql
-- 用户表
CREATE TABLE users (
    id UUID PRIMARY KEY,
    email VARCHAR(255) UNIQUE,
    password_hash VARCHAR(255),
    balance DECIMAL(10, 2),
    traffic_used BIGINT,
    traffic_limit BIGINT,
    package_id UUID,
    expire_at TIMESTAMP,
    status VARCHAR(20),
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);

-- 节点表
CREATE TABLE nodes (
    id UUID PRIMARY KEY,
    name VARCHAR(100),
    region VARCHAR(50),
    protocol VARCHAR(20),
    host VARCHAR(255),
    port INT,
    config JSONB,
    load INT,
    status VARCHAR(20),
    created_at TIMESTAMP
);

-- 套餐表
CREATE TABLE packages (
    id UUID PRIMARY KEY,
    name VARCHAR(100),
    price DECIMAL(10, 2),
    traffic_limit BIGINT,
    duration_days INT,
    features JSONB,
    created_at TIMESTAMP
);

-- 订单表
CREATE TABLE orders (
    id UUID PRIMARY KEY,
    user_id UUID,
    package_id UUID,
    amount DECIMAL(10, 2),
    status VARCHAR(20),
    payment_method VARCHAR(20),
    paid_at TIMESTAMP,
    created_at TIMESTAMP
);

-- 流量记录表
CREATE TABLE traffic_logs (
    id UUID PRIMARY KEY,
    user_id UUID,
    node_id UUID,
    upload BIGINT,
    download BIGINT,
    recorded_at TIMESTAMP
);
```

## API 设计

### RESTful API

```
# 用户相关
POST   /api/v1/auth/register     # 注册
POST   /api/v1/auth/login        # 登录
GET    /api/v1/users/me          # 当前用户信息
PUT    /api/v1/users/me          # 更新用户信息

# 节点相关
GET    /api/v1/nodes             # 获取节点列表
GET    /api/v1/nodes/:id         # 获取节点详情
GET    /api/v1/nodes/:id/config  # 获取节点配置（需认证）

# 套餐相关
GET    /api/v1/packages          # 获取套餐列表
POST   /api/v1/orders            # 创建订单
GET    /api/v1/orders            # 获取订单列表

# 管理后台
GET    /api/v1/admin/users       # 用户列表
PUT    /api/v1/admin/users/:id   # 更新用户
GET    /api/v1/admin/stats       # 统计数据
```

## 安全考虑

1. **传输安全**：所有 API 使用 HTTPS
2. **认证授权**：JWT Token + Refresh Token
3. **密码安全**：bcrypt 加密存储
4. **流量加密**：VPN 协议自带加密
5. **防滥用**：限流、黑名单、异常检测
6. **审计日志**：关键操作记录日志