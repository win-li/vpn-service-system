import { Router } from 'express';
import { PaymentController } from '../controllers/PaymentController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// 创建支付订单
router.post('/create', authMiddleware, PaymentController.createPayment);

// 查询支付状态
router.get('/status/:orderNo', authMiddleware, PaymentController.queryStatus);

// 支付回调（无需认证）
router.post('/notify/wechat', PaymentController.wechatNotify);
router.post('/notify/alipay', PaymentController.alipayNotify);

export default router;