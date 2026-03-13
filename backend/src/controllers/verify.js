const crypto = require('crypto');
const db = require('../config/database');

class VerifyController {
  /**
   * 二维码验证（门禁设备调用）
   */
  async verifyQrcode(req, res) {
    const connection = await db.getConnection();
    try {
      const { qrData, timestamp } = req.query;

      // 基础校验
      if (!qrData) {
        return res.status(400).json({
          success: false,
          error: '缺少二维码数据'
        });
      }

      // 防重放攻击（可选）
      if (Math.abs(Date.now() - parseInt(timestamp)) > 30000) {
        return res.status(400).json({
          success: false,
          error: '请求超时'
        });
      }

      // 计算二维码哈希
      const qrHash = crypto
        .createHmac('sha256', process.env.QR_SECRET_KEY)
        .update(qrData)
        .digest('hex');

      // 查询访客记录
      const [visitors] = await connection.query(
        'SELECT * FROM visitors WHERE qrcode_hash = ? AND access_method = ?',
        [qrHash, 'qrcode']
      );

      if (visitors.length === 0) {
        return res.json({
          success: false,
          error: '二维码无效'
        });
      }

      const visitor = visitors[0];

      // 检查二维码是否已使用
      if (visitor.qrcode_used) {
        return res.json({
          success: false,
          error: '二维码已使用'
        });
      }

      // 检查有效期
      const now = new Date();
      if (now < visitor.valid_from || now > visitor.valid_until) {
        return res.json({
          success: false,
          error: '二维码已过期'
        });
      }

      // 标记二维码已使用
      await connection.query(
        'UPDATE visitors SET qrcode_used = ? WHERE id = ?',
        [true, visitor.id]
      );

      // 记录通行（需要在门禁设备ID，这里先使用默认值1）
      // 注意：实际应该从请求中获取设备ID
      const defaultDeviceId = 1;

      await connection.query(
        `INSERT INTO access_records (visitor_id, visitor_name, visitor_id_card, device_id, access_method, access_result, access_time)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [visitor.id, visitor.name, visitor.id_card, defaultDeviceId, 'qrcode', 'success', now]
      );

      res.json({
        success: true,
        message: '验证通过',
        data: {
          visitorName: visitor.name,
          validUntil: visitor.valid_until
        }
      });
    } catch (error) {
      console.error('二维码验证失败:', error);
      res.status(500).json({
        success: false,
        error: '验证失败'
      });
    } finally {
      connection.release();
    }
  }
}

module.exports = new VerifyController();
