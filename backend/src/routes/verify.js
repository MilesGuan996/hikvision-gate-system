const express = require('express');
const router = express.Router();
const verifyController = require('../controllers/verify');

// 二维码验证（门禁设备调用）
router.get('/qrcode', verifyController.verifyQrcode);

module.exports = router;
