-- VPN 项目数据库初始化脚本
-- 数据库: PostgreSQL

-- ============================================
-- 1. 用户表
-- ============================================
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20) UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    nickname VARCHAR(50),
    avatar VARCHAR(255),
    
    -- 会员信息
    package_id UUID,
    expire_at TIMESTAMP WITH TIME ZONE,
    traffic_used BIGINT DEFAULT 0,        -- 已用流量（字节）
    traffic_limit BIGINT DEFAULT 0,       -- 流量限制（字节）
    
    -- 推广相关
    invite_code VARCHAR(20) UNIQUE,       -- 邀请码
    invited_by UUID,                      -- 邀请人
    commission_balance DECIMAL(10, 2) DEFAULT 0,  -- 佣金余额
    
    -- 状态
    status VARCHAR(20) DEFAULT 'active',  -- active, suspended, expired
    role VARCHAR(20) DEFAULT 'user',      -- user, admin
    
    -- 时间戳
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login_at TIMESTAMP WITH TIME ZONE,
    
    CONSTRAINT fk_invited_by FOREIGN KEY (invited_by) REFERENCES users(id)
);

-- 用户索引
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_invite_code ON users(invite_code);
CREATE INDEX idx_users_status ON users(status);

-- ============================================
-- 2. 节点表
-- ============================================
CREATE TABLE IF NOT EXISTS nodes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    region VARCHAR(50) NOT NULL,          -- 地区: cn, hk, jp, us, sg, kr...
    country VARCHAR(50),                   -- 国家名称
    
    -- 连接信息
    host VARCHAR(255) NOT NULL,           -- IP 或域名
    port INT NOT NULL,
    protocol VARCHAR(20) NOT NULL,        -- wireguard, v2ray, shadowsocks, l2tp
    
    -- 配置（JSON格式存储各协议的配置）
    config JSONB DEFAULT '{}',
    
    -- 状态
    status VARCHAR(20) DEFAULT 'active',  -- active, maintenance, offline
    load INT DEFAULT 0,                   -- 负载 0-100
    online_users INT DEFAULT 0,           -- 在线用户数
    uptime_percent DECIMAL(5, 2) DEFAULT 100,  -- 在线率
    
    -- 流量统计
    total_upload BIGINT DEFAULT 0,
    total_download BIGINT DEFAULT 0,
    
    -- 标签
    tags TEXT[] DEFAULT '{}',             -- ['高速', '稳定', 'Netflix']
    
    -- 时间戳
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_check_at TIMESTAMP WITH TIME ZONE
);

-- 节点索引
CREATE INDEX idx_nodes_region ON nodes(region);
CREATE INDEX idx_nodes_protocol ON nodes(protocol);
CREATE INDEX idx_nodes_status ON nodes(status);

-- ============================================
-- 3. 套餐表
-- ============================================
CREATE TABLE IF NOT EXISTS packages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,           -- 套餐名称
    description TEXT,
    
    -- 价格
    price DECIMAL(10, 2) NOT NULL,        -- 价格
    original_price DECIMAL(10, 2),        -- 原价（用于显示折扣）
    currency VARCHAR(10) DEFAULT 'CNY',   -- 货币: CNY, USD
    
    -- 流量与时长
    traffic_limit BIGINT NOT NULL,        -- 流量限制（字节）-1表示无限
    duration_days INT NOT NULL,           -- 有效天数
    
    -- 设备限制
    device_limit INT DEFAULT 1,           -- 同时在线设备数
    
    -- 功能特性
    features JSONB DEFAULT '{}',          -- {"protocols": ["wireguard", "v2ray"], "nodes": "all"}
    
    -- 排序与状态
    sort_order INT DEFAULT 0,
    status VARCHAR(20) DEFAULT 'active',
    
    -- 时间戳
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 4. 订单表
-- ============================================
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_no VARCHAR(50) UNIQUE NOT NULL, -- 订单号
    
    -- 用户与套餐
    user_id UUID NOT NULL,
    package_id UUID NOT NULL,
    
    -- 金额
    amount DECIMAL(10, 2) NOT NULL,       -- 实付金额
    original_amount DECIMAL(10, 2),       -- 原价
    
    -- 支付信息
    payment_method VARCHAR(20),           -- wechat, alipay, usdt
    payment_no VARCHAR(100),              -- 支付流水号
    paid_at TIMESTAMP WITH TIME ZONE,
    
    -- 状态
    status VARCHAR(20) DEFAULT 'pending', -- pending, paid, cancelled, refunded
    
    -- 时间戳
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT fk_order_user FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT fk_order_package FOREIGN KEY (package_id) REFERENCES packages(id)
);

-- 订单索引
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at);

-- ============================================
-- 5. 流量记录表
-- ============================================
CREATE TABLE IF NOT EXISTS traffic_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    node_id UUID NOT NULL,
    
    -- 流量
    upload BIGINT DEFAULT 0,              -- 上传（字节）
    download BIGINT DEFAULT 0,            -- 下载（字节）
    
    -- 时间
    recorded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT fk_traffic_user FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT fk_traffic_node FOREIGN KEY (node_id) REFERENCES nodes(id)
);

-- 流量记录索引（按时间分区查询）
CREATE INDEX idx_traffic_logs_user_id ON traffic_logs(user_id);
CREATE INDEX idx_traffic_logs_recorded_at ON traffic_logs(recorded_at);

-- ============================================
-- 6. 工单表
-- ============================================
CREATE TABLE IF NOT EXISTS tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    
    -- 工单信息
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(50),                 -- technical, billing, other
    
    -- 状态
    status VARCHAR(20) DEFAULT 'open',    -- open, processing, closed
    priority VARCHAR(20) DEFAULT 'normal', -- low, normal, high
    
    -- 处理人
    assigned_to UUID,
    
    -- 时间戳
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    closed_at TIMESTAMP WITH TIME ZONE,
    
    CONSTRAINT fk_ticket_user FOREIGN KEY (user_id) REFERENCES users(id)
);

-- ============================================
-- 7. 工单回复表
-- ============================================
CREATE TABLE IF NOT EXISTS ticket_replies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id UUID NOT NULL,
    user_id UUID NOT NULL,
    content TEXT NOT NULL,
    is_staff BOOLEAN DEFAULT FALSE,       -- 是否客服回复
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT fk_reply_ticket FOREIGN KEY (ticket_id) REFERENCES tickets(id),
    CONSTRAINT fk_reply_user FOREIGN KEY (user_id) REFERENCES users(id)
);

-- ============================================
-- 8. 节点配置表（用户专属配置）
-- ============================================
CREATE TABLE IF NOT EXISTS user_node_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    node_id UUID NOT NULL,
    
    -- 协议配置
    protocol VARCHAR(20) NOT NULL,
    config TEXT NOT NULL,                 -- 加密的配置内容
    
    -- 时间戳
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT fk_unc_user FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT fk_unc_node FOREIGN KEY (node_id) REFERENCES nodes(id),
    CONSTRAINT unique_user_node_protocol UNIQUE (user_id, node_id, protocol)
);

-- ============================================
-- 9. 系统配置表
-- ============================================
CREATE TABLE IF NOT EXISTS system_configs (
    key VARCHAR(100) PRIMARY KEY,
    value TEXT,
    description TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 10. 操作日志表
-- ============================================
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    action VARCHAR(100) NOT NULL,         -- 操作类型
    target VARCHAR(100),                  -- 操作对象
    details JSONB,                        -- 详细信息
    ip VARCHAR(50),
    user_agent TEXT,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 初始数据
-- ============================================

-- 插入默认套餐
INSERT INTO packages (name, description, price, original_price, traffic_limit, duration_days, device_limit, features, sort_order) VALUES
('体验套餐', '新用户体验，限时优惠', 9.90, 19.90, 10737418240, 7, 1, '{"protocols": ["wireguard"], "nodes": "partial"}', 1),
('月度套餐', '标准月度会员', 29.90, 39.90, 107374182400, 30, 2, '{"protocols": ["wireguard", "v2ray", "shadowsocks"], "nodes": "all"}', 2),
('季度套餐', '超值季度会员', 79.90, 119.90, 322122547200, 90, 3, '{"protocols": ["wireguard", "v2ray", "shadowsocks", "l2tp"], "nodes": "all"}', 3),
('年度套餐', '尊享年度会员', 199.90, 479.90, 0, 365, 5, '{"protocols": ["wireguard", "v2ray", "shadowsocks", "l2tp"], "nodes": "all", "unlimited_traffic": true}', 4);

-- 插入默认系统配置
INSERT INTO system_configs (key, value, description) VALUES
('site_name', 'VPN Service', '网站名称'),
('site_url', 'https://vpn.example.com', '网站地址'),
('invite_reward', '10', '邀请奖励（元）'),
('commission_rate', '0.1', '佣金比例'),
('traffic_alert_percent', '80', '流量告警阈值');

-- ============================================
-- 更新时间触发器
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 为需要的表添加触发器
CREATE TRIGGER trigger_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trigger_nodes_updated_at BEFORE UPDATE ON nodes FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trigger_packages_updated_at BEFORE UPDATE ON packages FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trigger_orders_updated_at BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trigger_tickets_updated_at BEFORE UPDATE ON tickets FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================
-- 完成提示
-- ============================================
SELECT '✅ 数据库初始化完成！' AS message;