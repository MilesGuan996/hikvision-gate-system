const db = require('../config/database');
const { hikvisionService } = require('../services/hikvision');

class DeviceController {
  /**
   * 获取设备列表
   */
  async getDeviceList(req, res) {
    const connection = await db.getConnection();
    try {
      // 获取所有设备
      const [devices] = await connection.query('SELECT * FROM devices');

      // 获取每个设备今日通行人数
      const devicesWithStats = await Promise.all(
        devices.map(async (device) => {
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          const [stats] = await connection.query(
            `SELECT COUNT(*) as count
             FROM access_records
             WHERE device_id = ? AND access_time >= ? AND access_result = ?`,
            [device.id, today, 'success']
          );

          return {
            ...device,
            todayPassCount: stats[0].count
          };
        })
      );

      res.json({
        success: true,
        data: devicesWithStats
      });
    } catch (error) {
      console.error('获取设备列表失败:', error);
      res.status(500).json({ error: '获取设备列表失败' });
    } finally {
      connection.release();
    }
  }

  /**
   * 获取设备详情
   */
  async getDeviceDetail(req, res) {
    const connection = await db.getConnection();
    try {
      const deviceId = req.params.id;

      // 获取设备信息
      const [devices] = await connection.query(
        'SELECT * FROM devices WHERE id = ?',
        [deviceId]
      );

      if (devices.length === 0) {
        return res.status(404).json({ error: '设备不存在' });
      }

      const device = devices[0];

      // 获取今日通行统计
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const [todayStats] = await connection.query(
        `SELECT
          COUNT(*) as totalCount,
          SUM(CASE WHEN access_result = 'success' THEN 1 ELSE 0 END) as successCount,
          SUM(CASE WHEN access_result = 'failed' THEN 1 ELSE 0 END) as failedCount
         FROM access_records
         WHERE device_id = ? AND access_time >= ?`,
        [deviceId, today]
      );

      // 获取最近10条通行记录
      const [recentRecords] = await connection.query(
        `SELECT visitor_name, access_method, access_result, access_time
         FROM access_records
         WHERE device_id = ?
         ORDER BY access_time DESC
         LIMIT 10`,
        [deviceId]
      );

      res.json({
        success: true,
        data: {
          device,
          todayStats: todayStats[0],
          recentRecords
        }
      });
    } catch (error) {
      console.error('获取设备详情失败:', error);
      res.status(500).json({ error: '获取设备详情失败' });
    } finally {
      connection.release();
    }
  }

  /**
   * 远程开门
   */
  async remoteOpenDoor(req, res) {
    const connection = await db.getConnection();
    try {
      const deviceId = req.params.id;
      const staffId = req.staff.id;
      const staffName = req.staff.name;

      // 获取设备信息
      const [devices] = await connection.query(
        'SELECT * FROM devices WHERE id = ?',
        [deviceId]
      );

      if (devices.length === 0) {
        return res.status(404).json({ error: '设备不存在' });
      }

      const device = devices[0];

      // 检查设备是否在线
      if (device.status !== 'online') {
        return res.status(400).json({ error: '设备离线，无法远程开门' });
      }

      // 调用海康服务开门
      const result = await hikvisionService.remoteOpenDoor(device.device_id);

      if (result.success) {
        // 记录操作日志
        await connection.query(
          `INSERT INTO operation_logs (staff_id, staff_name, operation_type, operation_detail, ip_address)
           VALUES (?, ?, ?, ?, ?)`,
          [staffId, staffName, '远程开门', `设备: ${device.name}(${device.device_id})`, req.ip]
        );

        res.json({
          success: true,
          message: '开门成功'
        });
      } else {
        res.status(500).json({
          error: '开门失败',
          detail: result.message
        });
      }
    } catch (error) {
      console.error('远程开门失败:', error);
      res.status(500).json({ error: '远程开门失败，请稍后重试' });
    } finally {
      connection.release();
    }
  }
}

module.exports = new DeviceController();
