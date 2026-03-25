import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API 信息
app.get('/api/v1', (req, res) => {
  res.json({
    name: 'VPN Server API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    endpoints: {
      auth: {
        register: 'POST /api/v1/auth/register',
        login: 'POST /api/v1/auth/login',
        refresh: 'POST /api/v1/auth/refresh',
        me: 'GET /api/v1/auth/me (需要认证)',
        logout: 'POST /api/v1/auth/logout (需要认证)',
      },
      users: '/api/v1/users',
      nodes: '/api/v1/nodes',
      packages: '/api/v1/packages',
      orders: '/api/v1/orders',
    }
  });
});

// 路由
import authRoutes from './routes/auth';
import nodeRoutes from './routes/nodes';
import orderRoutes from './routes/orders';
import vpnRoutes from './routes/vpn';
import ticketRoutes from './routes/tickets';
import paymentRoutes from './routes/payment';
import couponRoutes from './routes/coupons';
import auditLogRoutes from './routes/audit-logs';
import analyticsRoutes from './routes/analytics';

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/nodes', nodeRoutes);
app.use('/api/v1', orderRoutes);
app.use('/api/v1/vpn', vpnRoutes);
app.use('/api/v1/tickets', ticketRoutes);
app.use('/api/v1/payment', paymentRoutes);
app.use('/api/v1/coupons', couponRoutes);
app.use('/api/v1/audit-logs', auditLogRoutes);
app.use('/api/v1/analytics', analyticsRoutes);

// 404 处理
app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    error: 'Not Found',
    path: req.path 
  });
});

// 错误处理
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('服务器错误:', err.stack);
  res.status(500).json({ 
    success: false, 
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 启动服务器
app.listen(PORT, () => {
  console.log('');
  console.log('🚀 VPN Server 已启动');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`📡 地址: http://localhost:${PORT}`);
  console.log(`📚 API:  http://localhost:${PORT}/api/v1`);
  console.log(`💚 健康: http://localhost:${PORT}/health`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('');
});

export default app;