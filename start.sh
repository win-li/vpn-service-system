#!/bin/bash

# VPN 项目一键启动脚本

echo "🚀 VPN 项目开发环境启动"
echo "========================"

# 检查 Docker 是否安装
if ! command -v docker &> /dev/null; then
    echo "❌ Docker 未安装，请先安装 Docker"
    exit 1
fi

# 检查 Docker Compose 是否安装
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose 未安装，请先安装 Docker Compose"
    exit 1
fi

# 启动服务
echo ""
echo "📦 启动 Docker 服务..."
docker-compose up -d

# 等待服务启动
echo ""
echo "⏳ 等待服务启动..."
sleep 5

# 检查服务状态
echo ""
echo "📊 服务状态:"
docker-compose ps

# 显示访问地址
echo ""
echo "✅ 启动完成！"
echo ""
echo "📍 访问地址:"
echo "   API:      http://localhost:3000"
echo "   管理后台:  http://localhost:8080"
echo "   数据库:    localhost:5432"
echo "   Redis:    localhost:6379"
echo "   Grafana:  http://localhost:3001 (admin/admin)"
echo ""
echo "📝 查看日志: docker-compose logs -f"
echo "🛑 停止服务: docker-compose down"
echo ""