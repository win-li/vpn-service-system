import { Router } from 'express';
import { CouponService } from '../services/CouponService';
import { authMiddleware, adminMiddleware } from '../middleware/auth';

const router = Router();

// 获取优惠券列表（管理员）
router.get('/', adminMiddleware, async (req, res) => {
  try {
    const { page, limit, status } = req.query;
    const result = await CouponService.listCoupons({
      status: status as string,
      page: parseInt(page as string) || 1,
      limit: parseInt(limit as string) || 20,
    });
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('获取优惠券列表错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// 创建优惠券（管理员）
router.post('/', adminMiddleware, async (req, res) => {
  try {
    const coupon = await CouponService.createCoupon(req.body);
    res.json({ success: true, coupon });
  } catch (error) {
    console.error('创建优惠券错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// 验证优惠券
router.post('/validate', authMiddleware, async (req, res) => {
  try {
    const { code, amount } = req.body;
    const result = await CouponService.validateCoupon(code, amount);
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('验证优惠券错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// 删除优惠券（管理员）
router.delete('/:id', adminMiddleware, async (req, res) => {
  try {
    await CouponService.deleteCoupon(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('删除优惠券错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// 禁用优惠券（管理员）
router.put('/:id/disable', adminMiddleware, async (req, res) => {
  try {
    await CouponService.disableCoupon(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('禁用优惠券错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

export default router;