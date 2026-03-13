# 海康威视门禁微信小程序

基于海康威视DS-K1T670M-QR人脸识别一体机的通行授权管理系统。

## 项目结构

```
hikvision-gate-system/
├── backend/              # 后端服务
│   ├── src/
│   │   ├── config/      # 配置文件
│   │   ├── controllers/ # 控制器
│   │   ├── middleware/  # 中间件
│   │   ├── models/      # 数据模型（预留）
│   │   ├── routes/      # 路由
│   │   ├── services/    # 业务服务
│   │   └── utils/       # 工具类
│   ├── uploads/         # 上传文件目录
│   ├── package.json
│   └── .env.example
├── miniprogram/         # 微信小程序
├── database/            # 数据库相关
│   └── schema.sql       # 数据库表结构
└── README.md
```

## 功能特性

### 访客端
- 来访登记（姓名/身份证/手机号）
- 人脸登记或二维码通行二选一
- 二维码当天有效

### 工作人员端
- 设备列表与状态监控
- 通行记录查询
- 远程开门

### 后台服务
- 海康设备对接（人脸下发、远程开门、记录拉取）
- 二维码验证
- 数据加密存储

## 技术栈

- **后端**: Node.js + Express
- **数据库**: MySQL
- **缓存**: Redis（可选）
- **存储**: 腾讯云COS
- **设备对接**: 海康ISAPI/SDK

## 快速开始

### 1. 环境要求

- Node.js >= 16
- MySQL >= 5.7
- Redis >= 6（可选）

### 2. 安装依赖

```bash
cd backend
npm install
```

### 3. 配置环境变量

复制 `.env.example` 为 `.env` 并配置：

```bash
cp .env.example .env
```

编辑 `.env` 文件，填入：
- 数据库连接信息
- 微信小程序AppID和Secret
- 腾讯云COS密钥
- 海康设备信息

### 4. 初始化数据库

```bash
mysql -u root -p < ../database/schema.sql
```

### 5. 启动服务

```bash
# 开发模式
npm run dev

# 生产模式
npm start
```

服务将在 `http://localhost:3000` 启动

## API文档

### 访客接口

| 接口 | 方法 | 描述 |
|------|------|------|
| `/api/visitor/face` | POST | 访客登记-人脸 |
| `/api/visitor/qrcode` | POST | 访客登记-二维码 |

### 工作人员接口

| 接口 | 方法 | 描述 |
|------|------|------|
| `/api/staff/login` | POST | 登录 |
| `/api/staff/info` | GET | 获取当前用户信息 |
| `/api/staff/change-password` | POST | 修改密码 |

### 设备接口

| 接口 | 方法 | 描述 |
|------|------|------|
| `/api/devices` | GET | 获取设备列表 |
| `/api/devices/:id` | GET | 获取设备详情 |
| `/api/devices/:id/open` | POST | 远程开门 |

### 记录接口

| 接口 | 方法 | 描述 |
|------|------|------|
| `/api/records` | GET | 查询通行记录 |
| `/api/records/today/stats` | GET | 今日统计 |

### 验证接口

| 接口 | 方法 | 描述 |
|------|------|------|
| `/api/verify/qrcode` | GET | 二维码验证 |

## 安全说明

- 所有敏感数据（身份证、手机号）使用SHA256加密存储
- 人脸图片存储在腾讯云COS，使用私有桶
- JWT令牌有效期7天
- HTTPS加密传输
- 二维码使用HMAC签名防篡改

## 海康设备对接

### 设备型号
- DS-K1T670M-QR人脸识别一体机

### 对接内容
1. 人脸库下发 - 添加访客人脸
2. 远程开门 - ISAPI接口
3. 通行记录拉取 - 事件查询接口
4. 设备状态监控 - 心跳检测

### 测试工具
- 海康iVMS-4200客户端
- Postman调试接口

## 开发计划

### MVP（2周）
- [x] 数据库设计
- [x] 后端API框架
- [x] 海康设备对接封装
- [ ] 小程序前端开发
- [ ] 联调测试

### 后续迭代
- 时间规则管理
- 数据分析和图表
- 记录导出
- 多品牌设备支持

## 常见问题

### Q: 海康设备无法连接？
A: 检查IP、端口、用户名密码是否正确，确保设备与服务器网络互通。

### Q: 人脸下发失败？
A: 检查人脸图片格式（JPEG），确保设备人脸库未满。

### Q: 二维码验证失败？
A: 检查QR_SECRET_KEY配置是否一致，二维码是否过期或已使用。

## 许可证

MIT
