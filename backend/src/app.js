const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件
app.use('/uploads', express.static('uploads'));

// 路由
const visitorRoutes = require('./routes/visitor');
const staffRoutes = require('./routes/staff');
const deviceRoutes = require('./routes/device');
const recordRoutes = require('./routes/record');
const verifyRoutes = require('./routes/verify');

app.use('/api/visitor', visitorRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/records', recordRoutes);
app.use('/api/verify', verifyRoutes);

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404处理
app.use((req, res) => {
  res.status(404).json({ error: '接口不存在' });
});

// 错误处理
app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  res.status(500).json({ error: '服务器内部错误' });
});

app.listen(PORT, () => {
  console.log(`🚀 服务器启动成功，端口: ${PORT}`);
  console.log(`📡 访问地址: http://localhost:${PORT}`);
});

module.exports = app;
