const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('../config/database');

class StaffController {
  /**
   * 工作人员登录
   */
  async login(req, res) {
    const connection = await db.getConnection();
    try {
      const { username, password } = req.body;

      // 基础校验
      if (!username || !password) {
        return res.status(400).json({ error: '用户名和密码不能为空' });
      }

      // 查询用户
      const [staff] = await connection.query(
        'SELECT * FROM staff WHERE username = ? AND status = ?',
        [username, 'active']
      );

      if (staff.length === 0) {
        return res.status(401).json({ error: '用户名或密码错误' });
      }

      // 验证密码
      const isPasswordValid = await bcrypt.compare(password, staff[0].password);
      if (!isPasswordValid) {
        return res.status(401).json({ error: '用户名或密码错误' });
      }

      // 生成JWT令牌
      const token = jwt.sign(
        {
          id: staff[0].id,
          username: staff[0].username,
          name: staff[0].name,
          role: staff[0].role
        },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );

      // 记录登录日志
      await connection.query(
        `INSERT INTO operation_logs (staff_id, staff_name, operation_type, operation_detail, ip_address)
         VALUES (?, ?, ?, ?, ?)`,
        [staff[0].id, staff[0].name, '登录', '工作人员登录', req.ip]
      );

      res.json({
        success: true,
        message: '登录成功',
        data: {
          token,
          staff: {
            id: staff[0].id,
            username: staff[0].username,
            name: staff[0].name,
            role: staff[0].role
          }
        }
      });
    } catch (error) {
      console.error('登录失败:', error);
      res.status(500).json({ error: '登录失败，请稍后重试' });
    } finally {
      connection.release();
    }
  }

  /**
   * 获取当前登录用户信息
   */
  async getCurrentStaff(req, res) {
    try {
      const staff = req.staff;
      res.json({
        success: true,
        data: staff
      });
    } catch (error) {
      console.error('获取用户信息失败:', error);
      res.status(500).json({ error: '获取用户信息失败' });
    }
  }

  /**
   * 修改密码
   */
  async changePassword(req, res) {
    const connection = await db.getConnection();
    try {
      const { oldPassword, newPassword } = req.body;
      const staffId = req.staff.id;

      // 基础校验
      if (!oldPassword || !newPassword) {
        return res.status(400).json({ error: '旧密码和新密码不能为空' });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ error: '新密码长度不能少于6位' });
      }

      // 查询用户
      const [staff] = await connection.query(
        'SELECT * FROM staff WHERE id = ?',
        [staffId]
      );

      // 验证旧密码
      const isPasswordValid = await bcrypt.compare(oldPassword, staff[0].password);
      if (!isPasswordValid) {
        return res.status(401).json({ error: '旧密码错误' });
      }

      // 加密新密码
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      // 更新密码
      await connection.query(
        'UPDATE staff SET password = ? WHERE id = ?',
        [hashedPassword, staffId]
      );

      // 记录操作日志
      await connection.query(
        `INSERT INTO operation_logs (staff_id, staff_name, operation_type, operation_detail)
         VALUES (?, ?, ?, ?)`,
        [staffId, req.staff.name, '修改密码', '修改登录密码']
      );

      res.json({
        success: true,
        message: '密码修改成功'
      });
    } catch (error) {
      console.error('修改密码失败:', error);
      res.status(500).json({ error: '修改密码失败，请稍后重试' });
    } finally {
      connection.release();
    }
  }

  /**
   * 退出登录
   */
  async logout(req, res) {
    try {
      // 记录操作日志
      const connection = await db.getConnection();
      await connection.query(
        `INSERT INTO operation_logs (staff_id, staff_name, operation_type, operation_detail)
         VALUES (?, ?, ?, ?)`,
        [req.staff.id, req.staff.name, '退出登录', '工作人员退出登录']
      );
      connection.release();

      res.json({
        success: true,
        message: '退出登录成功'
      });
    } catch (error) {
      console.error('退出登录失败:', error);
      res.status(500).json({ error: '退出登录失败' });
    }
  }
}

module.exports = new StaffController();
