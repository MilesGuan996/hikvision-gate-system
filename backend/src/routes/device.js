const express = require('express');
const router = express.Router();
const deviceController = require('../controllers/device');
const authMiddleware = require('../middleware/auth');

// 所有路由需要认证
router.use(authMiddleware);

// 获取设备列表
router.get('/', deviceController.getDeviceList);

// 获取设备详情
router.get('/:id', deviceController.getDeviceDetail);

// 远程开门
router.post('/:id/open', deviceController.remoteOpenDoor);

module.exports = router;
