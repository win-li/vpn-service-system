import { Router } from 'express';
import { Pool } from 'pg';
import { adminMiddleware } from '../middleware/auth';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const router = Router();

// 获取操作日志（管理员）
router.get('/', adminMiddleware, async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;

    const countResult = await pool.query('SELECT COUNT(*) FROM audit_logs');
    const total = parseInt(countResult.rows[0].count);

    const result = await pool.query(
      `SELECT al.*, u.email as user_email 
       FROM audit_logs al 
       LEFT JOIN users u ON al.user_id = u.id 
       ORDER BY al.created_at DESC 
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    res.json({ success: true, logs: result.rows, total });
  } catch (error) {
    console.error('获取操作日志错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// 记录操作日志
export async function logAudit(
  userId: string | null,
  action: string,
  description: string,
  ipAddress?: string,
  details?: any
) {
  try {
    await pool.query(
      `INSERT INTO audit_logs (user_id, action, description, ip_address, details, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [userId, action, description, ipAddress, JSON.stringify(details)]
    );
  } catch (error) {
    console.error('记录操作日志错误:', error);
  }
}

export default router;