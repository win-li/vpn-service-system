import { Router } from 'express';
import { VPNController } from '../controllers/VPNController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// 用户路由（需要登录）
router.get('/config', authMiddleware, VPNController.getConfig);
router.get('/nodes', VPNController.getAvailableNodes);
router.get('/nodes/:nodeId/latency', authMiddleware, VPNController.testLatency);

export default router;