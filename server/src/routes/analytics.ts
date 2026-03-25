import { Router } from 'express';
import { AnalyticsService } from '../services/AnalyticsService';
import { adminMiddleware } from '../middleware/auth';

const router = Router();

// 获取总体统计概览
router.get('/overview', adminMiddleware, async (req, res) => {
  try {
    const data = await AnalyticsService.getOverview();
    res.json({ success: true, data });
  } catch (error) {
    console.error('获取统计概览错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// 获取用户增长趋势
router.get('/user-growth', adminMiddleware, async (req, res) => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const data = await AnalyticsService.getUserGrowth(days);
    res.json({ success: true, data });
  } catch (error) {
    console.error('获取用户增长趋势错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// 获取收入趋势
router.get('/revenue-trend', adminMiddleware, async (req, res) => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const data = await AnalyticsService.getRevenueTrend(days);
    res.json({ success: true, data });
  } catch (error) {
    console.error('获取收入趋势错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// 获取流量趋势
router.get('/traffic-trend', adminMiddleware, async (req, res) => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const data = await AnalyticsService.getTrafficTrend(days);
    res.json({ success: true, data });
  } catch (error) {
    console.error('获取流量趋势错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// 获取节点性能统计
router.get('/node-performance', adminMiddleware, async (req, res) => {
  try {
    const data = await AnalyticsService.getNodePerformance();
    res.json({ success: true, data });
  } catch (error) {
    console.error('获取节点性能统计错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// 获取用户分布
router.get('/user-distribution', adminMiddleware, async (req, res) => {
  try {
    const data = await AnalyticsService.getUserDistribution();
    res.json({ success: true, data });
  } catch (error) {
    console.error('获取用户分布错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// 获取套餐销售统计
router.get('/package-sales', adminMiddleware, async (req, res) => {
  try {
    const data = await AnalyticsService.getPackageSales();
    res.json({ success: true, data });
  } catch (error) {
    console.error('获取套餐销售统计错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

// 获取实时在线用户
router.get('/online-users', adminMiddleware, async (req, res) => {
  try {
    const data = await AnalyticsService.getOnlineUsers();
    res.json({ success: true, data });
  } catch (error) {
    console.error('获取在线用户错误:', error);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

export default router;