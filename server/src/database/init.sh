#!/bin/bash

# VPN 项目数据库初始化脚本

echo "🚀 开始初始化数据库..."

# 检查 PostgreSQL 是否运行
until PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -U $DB_USER -d postgres -c '\q'; do
    echo "⏳ 等待 PostgreSQL 启动..."
    sleep 2
done

# 创建数据库（如果不存在）
echo "📦 创建数据库..."
PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -U $DB_USER -d postgres -c "CREATE DATABASE $DB_NAME;" 2>/dev/null || true

# 执行初始化 SQL
echo "📋 执行初始化脚本..."
PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -U $DB_USER -d $DB_NAME -f /app/src/database/init.sql

echo "✅ 数据库初始化完成！"