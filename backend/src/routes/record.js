const express = require('express');
const router = express.Router();
const recordController = require('../controllers/record');
const authMiddleware = require('../middleware/auth');

// 所有路由需要认证
router.use(authMiddleware);

// 查询通行记录
router.get('/', recordController.getAccessRecords);

// 获取今日统计
router.get('/today/stats', recordController.getTodayStats);

module.exports = router;
