const jwt = require('jsonwebtoken');
require('dotenv').config();

const authMiddleware = (req, res, next) => {
  try {
    // 从请求头获取token
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({ error: '未提供认证令牌' });
    }

    // 验证token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 将用户信息附加到请求对象
    req.staff = {
      id: decoded.id,
      username: decoded.username,
      name: decoded.name,
      role: decoded.role
    };

    next();
  } catch (error) {
    console.error('认证失败:', error.message);
    return res.status(401).json({ error: '认证失败，请重新登录' });
  }
};

module.exports = authMiddleware;
