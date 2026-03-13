# 快速开始指南

## 📋 前置准备

在开始之前，请确保你已经准备好了以下资源：

### 必需资源
- ✅ 腾讯云服务器（已到位）
- ✅ 海康威视DS-K1T670M-QR设备（已到位）
- ✅ 微信小程序账号（需申请）
- ✅ 腾讯云COS对象存储（需开通）
- ✅ 域名（可选，用于HTTPS）

### 开发工具
- VS Code（推荐）
- 微信开发者工具
- Navicat/DataGrip（数据库管理）
- Postman（API测试）
- Git

---

## 🚀 快速启动（5分钟）

### 1. 本地启动后端服务

```bash
# 进入后端目录
cd backend

# 安装依赖
npm install

# 配置环境变量
cp .env.example .env
# 编辑.env文件，填入必要的配置

# 启动服务（开发模式）
npm run dev
```

服务将在 `http://localhost:3000` 启动

### 2. 初始化数据库

```bash
# 使用MySQL客户端执行
mysql -u root -p < database/schema.sql
```

### 3. 测试API接口

使用Postman测试：

**测试健康检查**
```bash
GET http://localhost:3000/health
```

预期返回：
```json
{
  "status": "ok",
  "timestamp": "2026-03-13T12:00:00.000Z"
}
```

**测试工作人员登录**（需要先创建账号）
```bash
POST http://localhost:3000/api/staff/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}
```

---

## 🔧 配置清单

### 环境变量配置 (.env)

打开 `backend/.env`，逐项配置：

```bash
# ===== 服务器配置 =====
PORT=3000
NODE_ENV=development

# ===== 数据库配置 =====
DB_HOST=localhost
DB_PORT=3306
DB_USER=root          # 修改为你的MySQL用户
DB_PASSWORD=your_pass  # 修改为你的MySQL密码
DB_NAME=hikvision_gate

# ===== JWT密钥 =====
JWT_SECRET=your_jwt_secret_key_change_in_production
# 生成随机密钥: openssl rand -base64 32

# ===== 微信小程序配置 =====
WX_APPID=your_wx_appid      # 从小程序后台获取
WX_SECRET=your_wx_secret     # 从小程序后台获取

# ===== 腾讯云COS配置 =====
COS_SECRET_ID=your_cos_secret_id    # 从腾讯云控制台获取
COS_SECRET_KEY=your_cos_secret_key  # 从腾讯云控制台获取
COS_BUCKET=hikvision-gate           # 你的COS桶名
COS_REGION=ap-guangzhou             # 你的COS区域

# ===== 海康设备配置 =====
HIKVISION_API_URL=http://192.168.1.100  # 修改为你的设备IP
HIKVISION_USERNAME=admin                  # 设备用户名
HIKVISION_PASSWORD=your_hik_password     # 设备密码

# ===== 二维码加密密钥 =====
QR_SECRET_KEY=your_qr_secret_key
# 生成随机密钥: openssl rand -base64 32
```

### 微信小程序配置

1. **登录微信小程序后台**
   - 访问：https://mp.weixin.qq.com
   - 开发 -> 开发设置
   - 复制AppID和AppSecret

2. **配置服务器域名**
   - 开发 -> 开发管理 -> 开发设置
   - 服务器域名配置：
     ```
     request合法域名: https://your-domain.com
     uploadFile合法域名: https://your-domain.com
     ```

3. **修改小程序配置**
   - 打开 `miniprogram/app.js`
   - 修改 `baseUrl` 为你的服务器地址：
     ```javascript
     globalData: {
       baseUrl: 'https://your-domain.com/api',  // 修改这里
       token: '',
       userInfo: null
     }
     ```

---

## 📝 数据库账号创建

登录MySQL后，创建专用数据库用户：

```sql
-- 连接数据库
mysql -u root -p

-- 创建数据库
CREATE DATABASE IF NOT EXISTS hikvision_gate DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 创建用户
CREATE USER 'hikvision'@'localhost' IDENTIFIED BY 'StrongPassword123!';

-- 授权
GRANT ALL PRIVILEGES ON hikvision_gate.* TO 'hikvision'@'localhost';
FLUSH PRIVILEGES;

-- 退出
EXIT;

-- 导入表结构
mysql -u hikvision -p hikvision_gate < database/schema.sql
```

---

## 🔑 创建管理员账号

数据库初始化后，需要创建管理员账号：

```sql
-- 连接数据库
mysql -u hikvision -p hikvision_gate

-- 插入管理员账号（密码: admin123）
INSERT INTO staff (username, password, name, role, status)
VALUES ('admin', '$2a$10$YourBcryptHashedPasswordHere', '管理员', 'admin', 'active');
```

**注意：** 需要先使用bcrypt加密密码。可以使用Node.js生成：

```javascript
const bcrypt = require('bcryptjs');
const password = 'admin123';
const hashedPassword = bcrypt.hashSync(password, 10);
console.log(hashedPassword);
```

---

## 🧪 测试海康设备连接

### 1. 确认设备信息
- 设备IP地址
- 设备用户名（默认：admin）
- 设备密码

### 2. 测试网络连通性
```bash
ping <设备IP>
```

### 3. 测试ISAPI接口
```bash
# 获取设备信息
curl -u admin:password http://<设备IP>/ISAPI/System/deviceInfo
```

预期返回：
```xml
<?xml version="1.0" encoding="UTF-8"?>
<DeviceInfo>
    <deviceName>DS-K1T670M-QR</deviceName>
    <serialNumber>...</serialNumber>
    ...
</DeviceInfo>
```

---

## 📱 小程序开发调试

### 1. 下载微信开发者工具
访问：https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html

### 2. 打开项目
- 启动微信开发者工具
- 导入项目：选择 `miniprogram` 目录
- 填入AppID（测试号或正式号）

### 3. 测试页面
- 访客登记：`pages/visitor/index`
- 工作人员登录：`pages/staff/login`

---

## 🐛 常见问题

### Q1: 启动后端服务失败？

**检查点：**
1. Node.js版本是否 >= 16
2. 端口3000是否被占用
3. 数据库连接是否正确

**解决方法：**
```bash
# 检查Node版本
node -v

# 检查端口占用
netstat -tlnp | grep 3000

# 测试数据库连接
mysql -u hikvision -p -e "SELECT 1"
```

### Q2: 微信小程序请求失败？

**检查点：**
1. 服务器域名是否已配置
2. 后端服务是否正常启动
3. 手机和电脑是否在同一网络（开发调试）

**解决方法：**
- 在小程序后台配置合法域名
- 检查后端服务日志
- 使用真机调试时确保手机能访问服务器

### Q3: 海康设备无法连接？

**检查点：**
1. 设备IP是否正确
2. 网络是否互通
3. 设备用户名密码是否正确
4. ISAPI接口是否开启

**解决方法：**
```bash
# 测试网络
telnet <设备IP> 80

# 检查设备配置
# 登录设备Web界面：http://<设备IP>
# 检查：设置 -> 网络配置 -> ISAPI设置
```

### Q4: 二维码生成失败？

**检查点：**
1. QR_SECRET_KEY是否配置
2. 数据是否加密成功

**解决方法：**
```bash
# 检查.env文件
grep QR_SECRET_KEY .env

# 查看后端日志
tail -f logs/app.log
```

---

## 📚 下一步

1. ✅ 完成本地环境配置
2. ✅ 测试后端API接口
3. ✅ 开发小程序前端页面
4. ✅ 海康设备联调测试
5. ✅ 腾讯云服务器部署
6. ✅ 小程序审核发布

---

## 💡 提示

- **开发模式**: 使用 `npm run dev` 启动，支持热重载
- **生产模式**: 使用 `npm start` 启动，使用PM2管理进程
- **日志查看**: 后端日志输出到控制台，生产环境使用PM2日志
- **代码规范**: 使用ESLint规范代码风格

---

**需要帮助？**
- 查看完整文档：[README.md](./README.md)
- 部署指南：[DEPLOYMENT.md](./DEPLOYMENT.md)
- 项目总结：[PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md)
