const db = require('../config/database');

class RecordController {
  /**
   * 获取通行记录列表
   */
  async getAccessRecords(req, res) {
    const connection = await db.getConnection();
    try {
      const { page = 1, pageSize = 20, startTime, endTime, deviceId, result } = req.query;

      // 构建查询条件
      let whereClauses = [];
      const queryParams = [];

      if (startTime) {
        whereClauses.push('access_time >= ?');
        queryParams.push(startTime);
      }

      if (endTime) {
        whereClauses.push('access_time <= ?');
        queryParams.push(endTime);
      }

      if (deviceId) {
        whereClauses.push('device_id = ?');
        queryParams.push(deviceId);
      }

      if (result) {
        whereClauses.push('access_result = ?');
        queryParams.push(result);
      }

      const whereClause = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

      // 获取总数
      const [countResult] = await connection.query(
        `SELECT COUNT(*) as total FROM access_records ${whereClause}`,
        queryParams
      );

      // 获取记录列表（带分页）
      const offset = (page - 1) * pageSize;
      const [records] = await connection.query(
        `SELECT
          ar.id,
          ar.visitor_name,
          ar.visitor_id_card,
          d.name as device_name,
          ar.access_method,
          ar.access_result,
          ar.fail_reason,
          ar.access_time
         FROM access_records ar
         LEFT JOIN devices d ON ar.device_id = d.id
         ${whereClause}
         ORDER BY ar.access_time DESC
         LIMIT ? OFFSET ?`,
        [...queryParams, parseInt(pageSize), offset]
      );

      // 脱敏处理身份证号
      const recordsWithMaskedId = records.map(record => ({
        ...record,
        visitor_id_card: record.visitor_id_card ? this.maskIdCard(record.visitor_id_card) : null
      }));

      res.json({
        success: true,
        data: {
          records: recordsWithMaskedId,
          pagination: {
            total: countResult[0].total,
            page: parseInt(page),
            pageSize: parseInt(pageSize),
            totalPages: Math.ceil(countResult[0].total / pageSize)
          }
        }
      });
    } catch (error) {
      console.error('获取通行记录失败:', error);
      res.status(500).json({ error: '获取通行记录失败' });
    } finally {
      connection.release();
    }
  }

  /**
   * 获取今日统计
   */
  async getTodayStats(req, res) {
    const connection = await db.getConnection();
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // 总体统计
      const [overallStats] = await connection.query(
        `SELECT
          COUNT(*) as totalRecords,
          SUM(CASE WHEN access_result = 'success' THEN 1 ELSE 0 END) as successCount,
          SUM(CASE WHEN access_result = 'failed' THEN 1 ELSE 0 END) as failedCount
         FROM access_records
         WHERE access_time >= ?`,
        [today]
      );

      // 按设备统计
      const [deviceStats] = await connection.query(
        `SELECT
          d.name as deviceName,
          d.status,
          COUNT(*) as totalCount,
          SUM(CASE WHEN access_result = 'success' THEN 1 ELSE 0 END) as successCount,
          SUM(CASE WHEN access_result = 'failed' THEN 1 ELSE 0 END) as failedCount
         FROM access_records ar
         LEFT JOIN devices d ON ar.device_id = d.id
         WHERE ar.access_time >= ?
         GROUP BY d.id, d.name, d.status
         ORDER BY successCount DESC`,
        [today]
      );

      // 在线设备数
      const [onlineDevices] = await connection.query(
        'SELECT COUNT(*) as count FROM devices WHERE status = ?',
        ['online']
      );

      res.json({
        success: true,
        data: {
          overall: overallStats[0],
          devices: deviceStats,
          onlineDeviceCount: onlineDevices[0].count
        }
      });
    } catch (error) {
      console.error('获取今日统计失败:', error);
      res.status(500).json({ error: '获取今日统计失败' });
    } finally {
      connection.release();
    }
  }

  /**
   * 身份证号脱敏
   */
  maskIdCard(idCard) {
    if (!idCard || idCard.length !== 18) return idCard;
    return idCard.substring(0, 6) + '********' + idCard.substring(14);
  }
}

module.exports = new RecordController();
