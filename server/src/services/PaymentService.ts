import { Request, Response } from 'express';
import crypto from 'crypto';

// 微信支付配置
const WECHAT_CONFIG = {
  appId: process.env.WECHAT_APP_ID || '',
  mchId: process.env.WECHAT_MCH_ID || '',
  apiKey: process.env.WECHAT_API_KEY || '',
  notifyUrl: process.env.WECHAT_NOTIFY_URL || '',
};

// 支付宝配置
const ALIPAY_CONFIG = {
  appId: process.env.ALIPAY_APP_ID || '',
  privateKey: process.env.ALIPAY_PRIVATE_KEY || '',
  publicKey: process.env.ALIPAY_PUBLIC_KEY || '',
  notifyUrl: process.env.ALIPAY_NOTIFY_URL || '',
};

export class PaymentService {
  // 生成微信支付签名
  static generateWechatSign(params: Record<string, string>): string {
    const sortedKeys = Object.keys(params).sort();
    const stringA = sortedKeys
      .filter(key => params[key] !== '' && key !== 'sign')
      .map(key => `${key}=${params[key]}`)
      .join('&');
    const stringSignTemp = `${stringA}&key=${WECHAT_CONFIG.apiKey}`;
    return crypto.createHash('md5').update(stringSignTemp).digest('hex').toUpperCase();
  }

  // 创建微信支付订单
  static async createWechatOrder(orderNo: string, amount: number, description: string): Promise<any> {
    const nonceStr = crypto.randomBytes(16).toString('hex');
    const timeStamp = Math.floor(Date.now() / 1000).toString();
    
    const params = {
      appid: WECHAT_CONFIG.appId,
      mch_id: WECHAT_CONFIG.mchId,
      nonce_str: nonceStr,
      body: description,
      out_trade_no: orderNo,
      total_fee: Math.floor(amount * 100).toString(), // 转換為分
      spbill_create_ip: '127.0.0.1',
      notify_url: WECHAT_CONFIG.notifyUrl,
      trade_type: 'NATIVE', // 扫码支付
    };
    
    const sign = this.generateWechatSign(params);
    
    // 构建XML请求
    const xml = Object.entries({ ...params, sign })
      .map(([key, value]) => `<${key}>${value}</${key}>`)
      .join('');
    
    // 调用微信支付API
    try {
      const response = await fetch('https://api.mch.weixin.qq.com/pay/unifiedorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/xml' },
        body: `<xml>${xml}</xml>`,
      });
      
      const text = await response.text();
      // 解析XML响应
      const codeUrlMatch = text.match(/<code_url><!\[CDATA\[(.*?)\]\]><\/code_url>/);
      
      if (codeUrlMatch) {
        return {
          success: true,
          codeUrl: codeUrlMatch[1], // 支付二维码链接
          orderNo,
        };
      }
      
      return { success: false, message: '创建支付订单失败' };
    } catch (error) {
      return { success: false, message: '支付请求失败' };
    }
  }

  // 创建支付宝订单
  static async createAlipayOrder(orderNo: string, amount: number, subject: string): Promise<any> {
    // 简化版支付宝支付
    // 实际需要使用支付宝SDK
    const params = {
      app_id: ALIPAY_CONFIG.appId,
      method: 'alipay.trade.page.pay',
      format: 'JSON',
      return_url: 'http://154.81.15.46:8080/orders',
      sign_type: 'RSA2',
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      version: '1.0',
      notify_url: ALIPAY_CONFIG.notifyUrl,
      biz_content: JSON.stringify({
        out_trade_no: orderNo,
        total_amount: amount.toFixed(2),
        subject: subject,
        product_code: 'FAST_INSTANT_TRADE_PAY',
      }),
    };
    
    // 实际需要签名
    return {
      success: true,
      // 支付宝支付页面URL
      payUrl: `https://openapi.alipay.com/gateway.do?${new URLSearchParams(params as any).toString()}`,
      orderNo,
    };
  }

  // USDT支付（简化版）
  static async createUSDTOrder(orderNo: string, amount: number): Promise<any> {
    // USDT支付地址（需要对接TRON或ERC20）
    const walletAddress = process.env.USDT_WALLET_ADDRESS || 'TRC20_ADDRESS';
    
    // 简单的价格转换（假设 1 USDT = 7 CNY）
    const usdtAmount = (amount / 7).toFixed(2);
    
    return {
      success: true,
      walletAddress,
      amount: usdtAmount,
      network: 'TRC20',
      orderNo,
    };
  }

  // 验证微信支付回调
  static verifyWechatNotify(params: Record<string, string>): boolean {
    const sign = params.sign;
    const calculatedSign = this.generateWechatSign(params);
    return sign === calculatedSign;
  }

  // 处理支付回调
  static async handlePaymentNotify(
    paymentMethod: 'wechat' | 'alipay' | 'usdt',
    data: any
  ): Promise<{ success: boolean; orderNo?: string }> {
    switch (paymentMethod) {
      case 'wechat':
        if (data.return_code === 'SUCCESS' && data.result_code === 'SUCCESS') {
          return { success: true, orderNo: data.out_trade_no };
        }
        break;
      case 'alipay':
        if (data.trade_status === 'TRADE_SUCCESS') {
          return { success: true, orderNo: data.out_trade_no };
        }
        break;
      case 'usdt':
        // USDT需要监听区块链交易
        return { success: true, orderNo: data.orderNo };
    }
    return { success: false };
  }
}