import { Request, Response } from 'express';
import { PaymentService } from '../services/PaymentService';
import { OrderModel } from '../models/Package';

export class PaymentController {
  // 创建支付订单
  static async createPayment(req: Request, res: Response) {
    try {
      const { orderNo, paymentMethod } = req.body;
      
      if (!orderNo || !paymentMethod) {
        return res.status(400).json({ 
          success: false, 
          message: '缺少订单号或支付方式' 
        });
      }
      
      // 获取订单信息
      const order = await OrderModel.findByOrderNo(orderNo);
      if (!order) {
        return res.status(404).json({ 
          success: false, 
          message: '订单不存在' 
        });
      }
      
      if (order.status !== 'pending') {
        return res.status(400).json({ 
          success: false, 
          message: '订单状态不正确' 
        });
      }
      
      let result;
      const description = `VPN套餐购买 - ${orderNo}`;
      
      switch (paymentMethod) {
        case 'wechat':
          result = await PaymentService.createWechatOrder(
            orderNo, 
            order.amount, 
            description
          );
          break;
        case 'alipay':
          result = await PaymentService.createAlipayOrder(
            orderNo, 
            order.amount, 
            description
          );
          break;
        case 'usdt':
          result = await PaymentService.createUSDTOrder(orderNo, order.amount);
          break;
        default:
          return res.status(400).json({ 
            success: false, 
            message: '不支持的支付方式' 
          });
      }
      
      res.json({ 
        success: true, 
        paymentMethod,
        ...result 
      });
    } catch (error) {
      console.error('创建支付订单错误:', error);
      res.status(500).json({ 
        success: false, 
        message: '服务器错误' 
      });
    }
  }

  // 微信支付回调
  static async wechatNotify(req: Request, res: Response) {
    try {
      const data = req.body;
      
      // 验证签名
      if (!PaymentService.verifyWechatNotify(data)) {
        return res.send('<xml><return_code><![CDATA[FAIL]]></return_code></xml>');
      }
      
      const result = await PaymentService.handlePaymentNotify('wechat', data);
      
      if (result.success && result.orderNo) {
        // 更新订单状态
        await OrderModel.markPaid(
          result.orderNo, 
          'wechat', 
          data.transaction_id
        );
      }
      
      res.send('<xml><return_code><![CDATA[SUCCESS]]></return_code></xml>');
    } catch (error) {
      console.error('微信支付回调错误:', error);
      res.send('<xml><return_code><![CDATA[FAIL]]></return_code></xml>');
    }
  }

  // 支付宝回调
  static async alipayNotify(req: Request, res: Response) {
    try {
      const data = req.body;
      
      const result = await PaymentService.handlePaymentNotify('alipay', data);
      
      if (result.success && result.orderNo) {
        await OrderModel.markPaid(
          result.orderNo, 
          'alipay', 
          data.trade_no
        );
      }
      
      res.send('success');
    } catch (error) {
      console.error('支付宝回调错误:', error);
      res.send('fail');
    }
  }

  // 查询支付状态
  static async queryStatus(req: Request, res: Response) {
    try {
      const { orderNo } = req.params;
      
      const order = await OrderModel.findByOrderNo(orderNo);
      
      if (!order) {
        return res.status(404).json({ 
          success: false, 
          message: '订单不存在' 
        });
      }
      
      res.json({ 
        success: true, 
        status: order.status,
        paidAt: order.paid_at,
        paymentMethod: order.payment_method,
      });
    } catch (error) {
      console.error('查询支付状态错误:', error);
      res.status(500).json({ 
        success: false, 
        message: '服务器错误' 
      });
    }
  }
}