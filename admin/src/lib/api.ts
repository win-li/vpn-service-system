const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://154.81.15.46:3000/api/v1';

class ApiClient {
  private token: string | null = null;

  setToken(token: string) {
    this.token = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', token);
    }
  }

  getToken(): string | null {
    if (this.token) return this.token;
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('token');
    }
    return this.token;
  }

  clearToken() {
    this.token = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
    }
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    const token = this.getToken();
    if (token) {
      (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || '请求失败');
    }

    return data;
  }

  // 认证
  async login(email: string, password: string) {
    const data = await this.request<{ success: boolean; token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (data.success && data.token) {
      this.setToken(data.token);
    }
    return data;
  }

  async getMe() {
    return this.request<{ success: boolean; user: any }>('/auth/me');
  }

  // 用户管理
  async getUsers(params?: { page?: number; limit?: number; status?: string }) {
    const query = new URLSearchParams(params as any).toString();
    return this.request<{ success: boolean; users: any[]; total: number }>(`/admin/users?${query}`);
  }

  async updateUser(id: string, data: any) {
    return this.request<{ success: boolean; user: any }>(`/admin/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // 节点管理
  async getNodes() {
    return this.request<{ success: boolean; nodes: any[] }>('/nodes');
  }

  async createNode(data: any) {
    return this.request<{ success: boolean; node: any }>('/nodes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateNode(id: string, data: any) {
    return this.request<{ success: boolean; node: any }>(`/nodes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteNode(id: string) {
    return this.request<{ success: boolean }>(`/nodes/${id}`, {
      method: 'DELETE',
    });
  }

  async getNodeStats() {
    return this.request<{ success: boolean; stats: any }>('/nodes/stats');
  }

  // 订单管理
  async getOrders(params?: { page?: number; limit?: number; status?: string }) {
    const query = new URLSearchParams(params as any).toString();
    return this.request<{ success: boolean; orders: any[]; total: number }>(`/admin/orders?${query}`);
  }

  // 套餐管理
  async getPackages() {
    return this.request<{ success: boolean; packages: any[] }>('/packages');
  }

  // 优惠券
  async getCoupons(params?: { page?: number; limit?: number }) {
    const query = new URLSearchParams(params as any).toString();
    return this.request<{ success: boolean; coupons: any[]; total: number }>(`/coupons?${query}`);
  }

  async createCoupon(data: any) {
    return this.request<{ success: boolean; coupon: any }>('/coupons', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deleteCoupon(id: string) {
    return this.request<{ success: boolean }>(`/coupons/${id}`, { method: 'DELETE' });
  }

  // 用户限制
  async setUserLimit(userId: string, data: any) {
    return this.request<{ success: boolean }>(`/users/${userId}/limit`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // 操作日志
  async getAuditLogs(params?: { page?: number; limit?: number }) {
    const query = new URLSearchParams(params as any).toString();
    return this.request<{ success: boolean; logs: any[]; total: number }>(`/audit-logs?${query}`);
  }

  // 支付
  async createPayment(orderNo: string, paymentMethod: string) {
    return this.request<{ success: boolean; payUrl?: string; codeUrl?: string }>(
      '/payment/create',
      {
        method: 'POST',
        body: JSON.stringify({ orderNo, paymentMethod }),
      }
    );
  }

  async getPaymentStatus(orderNo: string) {
    return this.request<{ success: boolean; status: string }>(`/payment/status/${orderNo}`);
  }

  // 数据分析
  async getAnalyticsOverview() {
    return this.request<{ success: boolean; data: any }>('/analytics/overview');
  }

  async getUserGrowth(days: number = 30) {
    return this.request<{ success: boolean; data: any[] }>(`/analytics/user-growth?days=${days}`);
  }

  async getRevenueTrend(days: number = 30) {
    return this.request<{ success: boolean; data: any[] }>(`/analytics/revenue-trend?days=${days}`);
  }

  async getTrafficTrend(days: number = 30) {
    return this.request<{ success: boolean; data: any[] }>(`/analytics/traffic-trend?days=${days}`);
  }

  async getNodePerformance() {
    return this.request<{ success: boolean; data: any[] }>('/analytics/node-performance');
  }

  async getUserDistribution() {
    return this.request<{ success: boolean; data: any[] }>('/analytics/user-distribution');
  }

  async getPackageSales() {
    return this.request<{ success: boolean; data: any[] }>('/analytics/package-sales');
  }

  async getOnlineUsers() {
    return this.request<{ success: boolean; data: any[] }>('/analytics/online-users');
  }
}

export const api = new ApiClient();