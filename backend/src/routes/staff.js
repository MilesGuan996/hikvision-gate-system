const express = require('express');
const router = express.Router();
const staffController = require('../controllers/staff');
const authMiddleware = require('../middleware/auth');

// 工作人员登录
router.post('/login', staffController.login);

// 需要认证的路由
router.use(authMiddleware);

// 获取当前登录用户信息
router.get('/info', staffController.getCurrentStaff);

// 修改密码
router.post('/change-password', staffController.changePassword);

// 退出登录
router.post('/logout', staffController.logout);

module.exports = router;
