# VPN Server API 文档

## 基础信息

- 基础 URL: `http://localhost:3000/api/v1`
- 认证方式: Bearer Token (JWT)

---

## 认证接口

### 1. 用户注册

**POST** `/auth/register`

**请求体:**
```json
{
  "email": "user@example.com",
  "password": "123456",
  "phone": "13800138000",
  "nickname": "用户昵称",
  "inviteCode": "ABCD1234"
}
```

**响应:**
```json
{
  "success": true,
  "message": "注册成功",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "nickname": "用户昵称",
    "role": "user",
    "status": "active",
    ...
  },
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

---

### 2. 用户登录

**POST** `/auth/login`

**请求体:**
```json
{
  "email": "user@example.com",
  "password": "123456"
}
```

**响应:**
```json
{
  "success": true,
  "message": "登录成功",
  "user": { ... },
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

---

### 3. 刷新令牌

**POST** `/auth/refresh`

**请求体:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

---

### 4. 获取当前用户信息

**GET** `/auth/me`

**请求头:**
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

**响应:**
```json
{
  "success": true,
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "nickname": "用户昵称",
    "traffic_used": 0,
    "traffic_limit": 0,
    "status": "active",
    ...
  }
}
```

---

### 5. 修改密码

**PUT** `/auth/password`

**请求头:**
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

**请求体:**
```json
{
  "oldPassword": "123456",
  "newPassword": "654321"
}
```

---

### 6. 登出

**POST** `/auth/logout`

**请求头:**
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

---

## 测试命令 (curl)

```bash
# 注册
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"123456"}'

# 登录
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"123456"}'

# 获取用户信息（替换 YOUR_TOKEN）
curl -X GET http://localhost:3000/api/v1/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 错误响应格式

```json
{
  "success": false,
  "message": "错误信息"
}
```

常见错误:
- 400: 请求参数错误
- 401: 未认证或认证失败
- 403: 权限不足
- 404: 资源不存在
- 500: 服务器错误