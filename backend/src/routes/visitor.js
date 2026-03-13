const express = require('express');
const router = express.Router();
const visitorController = require('../controllers/visitor');

// 访客登记 - 人脸
router.post('/face', visitorController.registerFace);

// 访客登记 - 二维码
router.post('/qrcode', visitorController.registerQrcode);

module.exports = router;
