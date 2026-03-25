import { Router } from 'express';
import { TicketController } from '../controllers/TicketController';
import { authMiddleware, adminMiddleware } from '../middleware/auth';

const router = Router();

// 用户路由
router.post('/', authMiddleware, TicketController.create);
router.get('/my', authMiddleware, TicketController.getMyTickets);
router.get('/:id', authMiddleware, TicketController.get);
router.post('/:id/reply', authMiddleware, TicketController.addReply);

// 管理员路由
router.get('/admin/list', authMiddleware, adminMiddleware, TicketController.list);
router.put('/admin/:id/status', authMiddleware, adminMiddleware, TicketController.updateStatus);
router.post('/admin/:id/reply', authMiddleware, adminMiddleware, TicketController.adminReply);

export default router;