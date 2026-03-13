# 海康威视门禁系统部署文档

## 腾讯云服务器配置

### 1. 服务器初始化

```bash
# 更新系统
sudo yum update -y

# 安装Node.js（使用nvm）
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 18
nvm use 18

# 安装MySQL
sudo yum install mysql-server -y
sudo systemctl start mysqld
sudo systemctl enable mysqld

# 安装Nginx
sudo yum install nginx -y
sudo systemctl start nginx
sudo systemctl enable nginx

# 安装PM2（进程管理）
npm install -g pm2
```

### 2. 数据库配置

```bash
# 获取MySQL临时密码
sudo grep 'temporary password' /var/log/mysqld.log

# 登录MySQL并修改密码
mysql -u root -p
ALTER USER 'root'@'localhost' IDENTIFIED BY 'YourStrongPassword';

# 创建数据库
CREATE DATABASE hikvision_gate DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# 创建专用数据库用户
CREATE USER 'hikvision'@'localhost' IDENTIFIED BY 'YourDBPassword';
GRANT ALL PRIVILEGES ON hikvision_gate.* TO 'hikvision'@'localhost';
FLUSH PRIVILEGES;
```

### 3. 部署后端服务

```bash
# 克隆代码
cd /var/www
git clone your-repo-url hikvision-gate-system
cd hikvision-gate-system/backend

# 安装依赖
npm install --production

# 配置环境变量
cp .env.example .env
vim .env
```

**环境变量配置：**

```bash
# 服务器配置
PORT=3000
NODE_ENV=production

# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=hikvision
DB_PASSWORD=YourDBPassword
DB_NAME=hikvision_gate

# JWT密钥（生成随机密钥）
JWT_SECRET=$(openssl rand -base64 32)

# 微信小程序配置
WX_APPID=your_wx_appid
WX_SECRET=your_wx_secret

# 腾讯云COS配置
COS_SECRET_ID=your_cos_secret_id
COS_SECRET_KEY=your_cos_secret_key
COS_BUCKET=hikvision-gate
COS_REGION=ap-guangzhou

# 海康设备配置
HIKVISION_API_URL=http://your_hik_device_ip
HIKVISION_USERNAME=admin
HIKVISION_PASSWORD=your_hik_password

# 二维码加密密钥
QR_SECRET_KEY=$(openssl rand -base64 32)
```

### 4. 初始化数据库

```bash
mysql -u hikvision -p hikvision_gate < ../database/schema.sql
```

### 5. 使用PM2启动服务

```bash
# 创建uploads目录
mkdir -p uploads

# 启动服务
pm2 start src/app.js --name hikvision-backend

# 设置开机自启
pm2 startup
pm2 save

# 查看日志
pm2 logs hikvision-backend
```

### 6. 配置Nginx反向代理

```bash
sudo vim /etc/nginx/conf.d/hikvision.conf
```

**Nginx配置：**

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 重定向到HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    # SSL证书配置（使用Let's Encrypt免费证书）
    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    # SSL优化
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    # 反向代理到Node.js
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # 静态文件缓存
    location /uploads {
        alias /var/www/hikvision-gate-system/backend/uploads;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    # 日志
    access_log /var/log/nginx/hikvision_access.log;
    error_log /var/log/nginx/hikvision_error.log;
}
```

### 7. 申请SSL证书

```bash
# 安装certbot
sudo yum install certbot python3-certbot-nginx -y

# 申请证书
sudo certbot --nginx -d your-domain.com

# 自动续期
sudo crontab -e
# 添加：
0 0,12 * * * /usr/bin/certbot renew --quiet
```

### 8. 防火墙配置

```bash
# 开放必要端口
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --permanent --add-port=3000/tcp  # Node.js服务端口
sudo firewall-cmd --reload
```

### 9. 海康设备配置

#### 网络配置
- 确保设备与服务器在同一网络或VPN互通
- 记录设备IP地址

#### 海康ISAPI配置
- 登录设备Web管理界面
- 开启ISAPI接口
- 配置事件回调地址（如需）
- 测试远程开门接口

#### 测试连接
```bash
# 使用curl测试海康设备接口
curl -u admin:password http://device-ip/ISAPI/System/deviceInfo
```

### 10. 监控和日志

#### PM2监控
```bash
# 查看状态
pm2 status

# 查看实时日志
pm2 logs hikvision-backend --lines 100

# 监控
pm2 monit
```

#### 日志轮转配置
```bash
# 安装logrotate
sudo yum install logrotate -y

# 创建配置
sudo vim /etc/logrotate.d/hikvision
```

**Logrotate配置：**
```
/var/www/hikvision-gate-system/backend/logs/*.log {
    daily
    rotate 7
    compress
    missingok
    notifempty
    copytruncate
}
```

## 微信小程序配置

### 1. 小程序后台配置

- 登录微信小程序后台
- 开发 -> 开发设置
- 记录AppID和AppSecret
- 配置服务器域名：
  - request合法域名：`https://your-domain.com`
  - uploadFile合法域名：`https://your-domain.com`

### 2. 后端配置小程序信息

在后端`.env`文件中填入：
```
WX_APPID=your_wx_appid
WX_SECRET=your_wx_secret
```

## 备份策略

### 数据库备份

```bash
# 创建备份脚本
sudo vim /var/backup/backup_db.sh
```

**备份脚本：**
```bash
#!/bin/bash
BACKUP_DIR="/var/backups/mysql"
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME="hikvision_gate"
DB_USER="hikvision"
DB_PASS="YourDBPassword"

mkdir -p $BACKUP_DIR

mysqldump -u$DB_USER -p$DB_PASS $DB_NAME | gzip > $BACKUP_DIR/${DB_NAME}_${DATE}.sql.gz

# 删除7天前的备份
find $BACKUP_DIR -name "*.sql.gz" -mtime +7 -delete
```

**设置定时任务：**
```bash
sudo crontab -e
# 每天凌晨2点备份
0 2 * * * /var/backup/backup_db.sh
```

## 性能优化

### 1. Nginx优化
- 开启Gzip压缩
- 配置缓存策略

### 2. Node.js优化
- 使用PM2集群模式
- 启用HTTP/2

### 3. 数据库优化
- 添加索引
- 定期清理过期数据

## 安全加固

### 1. 系统安全
- 定期更新系统
- 配置防火墙
- 禁用root远程登录

### 2. 应用安全
- 使用强密码
- 配置环境变量隔离
- 启用HTTPS
- 定期备份数据

## 故障排查

### 服务无法启动
```bash
# 查看PM2日志
pm2 logs hikvision-backend

# 查看端口占用
netstat -tlnp | grep 3000

# 检查数据库连接
mysql -u hikvision -p -e "SELECT 1"
```

### 数据库连接失败
- 检查数据库服务状态
- 检查防火墙规则
- 检查数据库用户权限

### 海康设备无法连接
- 检查设备IP是否正确
- 检查网络连通性
- 检查设备用户名密码
- 测试ISAPI接口

## 维护检查清单

- [ ] 每日：检查服务状态
- [ ] 每日：检查错误日志
- [ ] 每周：数据库备份验证
- [ ] 每月：安全更新
- [ ] 每月：清理过期数据
- [ ] 每月：审查访问日志

## 联系方式

如有问题，请联系：
- 技术支持：support@example.com
- 项目负责人：负责人联系方式
