import { Router } from 'express';
import { NodeController } from '../controllers/NodeController';
import { authMiddleware, adminMiddleware } from '../middleware/auth';

const router = Router();

// 公开路由（用户可访问）
router.get('/', NodeController.list);              // 获取节点列表
router.get('/best', NodeController.getBest);        // 获取最佳节点
router.get('/stats', NodeController.getStats);      // 获取节点统计
router.get('/:id', NodeController.get);             // 获取单个节点

// 管理员路由
router.post('/', authMiddleware, adminMiddleware, NodeController.create);           // 创建节点
router.put('/:id', authMiddleware, adminMiddleware, NodeController.update);         // 更新节点
router.delete('/:id', authMiddleware, adminMiddleware, NodeController.delete);      // 删除节点
router.put('/:id/status', authMiddleware, adminMiddleware, NodeController.updateStatus); // 更新状态

export default router;