import { Router } from 'express';
import { PackageController, OrderController } from '../controllers/PackageController';
import { authMiddleware, adminMiddleware } from '../middleware/auth';

const router = Router();

// 套餐路由（公开）
router.get('/packages', PackageController.list);
router.get('/packages/:id', PackageController.get);

// 订单路由（需要登录）
router.post('/orders', authMiddleware, OrderController.create);
router.get('/orders', authMiddleware, OrderController.getMyOrders);
router.get('/orders/:id', authMiddleware, OrderController.get);
router.post('/orders/:orderNo/cancel', authMiddleware, OrderController.cancel);

// 支付回调（内部）
router.post('/orders/payment-callback', OrderController.paymentCallback);

// 管理员路由
router.get('/admin/orders', authMiddleware, adminMiddleware, OrderController.list);

export default router;