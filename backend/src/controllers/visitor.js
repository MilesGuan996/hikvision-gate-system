const crypto = require('crypto');
const qrcode = require('qrcode');
const db = require('../config/database');
const { uploadToCOS } = require('../utils/cos');
const { hikvisionService } = require('../services/hikvision');

class VisitorController {
  /**
   * 访客登记 - 人脸
   */
  async registerFace(req, res) {
    const connection = await db.getConnection();
    try {
      const { name, idCard, phone, faceImageBase64, deviceId } = req.body;

      // 基础校验
      if (!name || !idCard || !phone || !faceImageBase64 || !deviceId) {
        return res.status(400).json({ error: '缺少必要参数' });
      }

      // 身份证格式校验
      if (!/^\d{17}[\dXx]$/.test(idCard)) {
        return res.status(400).json({ error: '身份证号格式错误' });
      }

      // 手机号格式校验
      if (!/^1[3-9]\d{9}$/.test(phone)) {
        return res.status(400).json({ error: '手机号格式错误' });
      }

      // 加密敏感信息
      const encryptedIdCard = crypto
        .createHash('sha256')
        .update(idCard)
        .digest('hex');

      const encryptedPhone = crypto
        .createHash('sha256')
        .update(phone)
        .digest('hex');

      // 1. 上传人脸图片到COS
      const faceImageUrl = await uploadToCOS(faceImageBase64, `faces/${Date.now()}.jpg`);

      // 2. 获取设备信息
      const [devices] = await connection.query(
        'SELECT * FROM devices WHERE device_id = ? AND status = ?',
        [deviceId, 'online']
      );

      if (devices.length === 0) {
        return res.status(400).json({ error: '设备不存在或离线' });
      }

      // 3. 调用海康服务，下发人脸到设备
      const personId = await hikvisionService.addFace(
        deviceId,
        { name, idCard, faceImageUrl }
      );

      // 4. 计算有效期（默认今日24:59:59）
      const today = new Date();
      const validFrom = today;
      const validUntil = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);

      // 5. 保存访客记录
      const [result] = await connection.query(
        `INSERT INTO visitors (name, id_card, phone, face_image_url, face_device_id, face_person_id, valid_from, valid_until, access_method)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [name, encryptedIdCard, encryptedPhone, faceImageUrl, deviceId, personId, validFrom, validUntil, 'face']
      );

      // 6. 记录操作日志
      await connection.query(
        `INSERT INTO operation_logs (operation_type, operation_detail, ip_address)
         VALUES (?, ?, ?)`,
        ['访客人脸登记', `访客: ${name}, 设备: ${deviceId}`, req.ip]
      );

      res.json({
        success: true,
        message: '登记成功，请前往门禁通行',
        data: {
          visitorId: result.insertId,
          validUntil: validUntil
        }
      });
    } catch (error) {
      console.error('人脸登记失败:', error);
      res.status(500).json({ error: '登记失败，请稍后重试' });
    } finally {
      connection.release();
    }
  }

  /**
   * 访客登记 - 二维码
   */
  async registerQrcode(req, res) {
    const connection = await db.getConnection();
    try {
      const { name, idCard, phone } = req.body;

      // 基础校验
      if (!name || !idCard || !phone) {
        return res.status(400).json({ error: '缺少必要参数' });
      }

      // 身份证格式校验
      if (!/^\d{17}[\dXx]$/.test(idCard)) {
        return res.status(400).json({ error: '身份证号格式错误' });
      }

      // 手机号格式校验
      if (!/^1[3-9]\d{9}$/.test(phone)) {
        return res.status(400).json({ error: '手机号格式错误' });
      }

      // 加密敏感信息
      const encryptedIdCard = crypto
        .createHash('sha256')
        .update(idCard)
        .digest('hex');

      const encryptedPhone = crypto
        .createHash('sha256')
        .update(phone)
        .digest('hex');

      // 计算有效期（默认今日24:59:59）
      const today = new Date();
      const validFrom = today;
      const validUntil = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);

      // 生成唯一的二维码哈希
      const visitorId = Date.now();
      const qrData = {
        visitorId,
        name,
        validUntil: validUntil.getTime()
      };

      // 加密二维码数据
      const qrString = JSON.stringify(qrData);
      const qrHash = crypto
        .createHmac('sha256', process.env.QR_SECRET_KEY)
        .update(qrString)
        .digest('hex');

      // 保存访客记录
      const [result] = await connection.query(
        `INSERT INTO visitors (name, id_card, phone, valid_from, valid_until, access_method, qrcode_hash)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [name, encryptedIdCard, encryptedPhone, validFrom, validUntil, 'qrcode', qrHash]
      );

      // 生成二维码图片
      const qrcodeDataUrl = await qrcode.toDataURL(qrString);

      // 记录操作日志
      await connection.query(
        `INSERT INTO operation_logs (operation_type, operation_detail, ip_address)
         VALUES (?, ?, ?)`,
        ['访客二维码登记', `访客: ${name}`, req.ip]
      );

      res.json({
        success: true,
        message: '二维码已生成，可扫码通行',
        data: {
          qrcode: qrcodeDataUrl,
          validUntil: validUntil,
          visitorId: result.insertId
        }
      });
    } catch (error) {
      console.error('二维码生成失败:', error);
      res.status(500).json({ error: '生成失败，请稍后重试' });
    } finally {
      connection.release();
    }
  }
}

module.exports = new VisitorController();
