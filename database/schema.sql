-- 海康威视门禁系统数据库设计

-- 创建数据库
CREATE DATABASE IF NOT EXISTS hikvision_gate DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE hikvision_gate;

-- 工作人员表
CREATE TABLE IF NOT EXISTS staff (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'ID',
  username VARCHAR(50) UNIQUE NOT NULL COMMENT '用户名',
  password VARCHAR(255) NOT NULL COMMENT '密码(bcrypt加密)',
  name VARCHAR(50) NOT NULL COMMENT '姓名',
  phone VARCHAR(20) COMMENT '手机号',
  role ENUM('admin', 'operator') DEFAULT 'operator' COMMENT '角色',
  status ENUM('active', 'disabled') DEFAULT 'active' COMMENT '状态',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_username (username),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='工作人员表';

-- 门禁设备表
CREATE TABLE IF NOT EXISTS devices (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'ID',
  device_id VARCHAR(100) UNIQUE NOT NULL COMMENT '设备唯一标识',
  name VARCHAR(100) NOT NULL COMMENT '设备名称',
  ip_address VARCHAR(50) NOT NULL COMMENT 'IP地址',
  port INT DEFAULT 80 COMMENT '端口',
  location VARCHAR(200) COMMENT '位置',
  model VARCHAR(50) DEFAULT 'DS-K1T670M-QR' COMMENT '设备型号',
  status ENUM('online', 'offline') DEFAULT 'offline' COMMENT '在线状态',
  door_status ENUM('open', 'closed') DEFAULT 'closed' COMMENT '门状态',
  last_heartbeat TIMESTAMP NULL COMMENT '最后心跳时间',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_device_id (device_id),
  INDEX idx_status (status),
  INDEX idx_last_heartbeat (last_heartbeat)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='门禁设备表';

-- 访客表
CREATE TABLE IF NOT EXISTS visitors (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'ID',
  name VARCHAR(50) NOT NULL COMMENT '姓名',
  id_card VARCHAR(18) NOT NULL COMMENT '身份证号(加密)',
  phone VARCHAR(20) NOT NULL COMMENT '手机号(加密)',
  face_image_url VARCHAR(500) COMMENT '人脸图片URL',
  face_device_id VARCHAR(100) COMMENT '下发到哪个设备的人脸库',
  face_person_id VARCHAR(100) COMMENT '海康设备人员ID',
  valid_from TIMESTAMP NOT NULL COMMENT '有效开始时间',
  valid_until TIMESTAMP NOT NULL COMMENT '有效结束时间',
  access_method ENUM('face', 'qrcode') NOT NULL COMMENT '通行方式',
  qrcode_hash VARCHAR(255) COMMENT '二维码哈希值',
  qrcode_used BOOLEAN DEFAULT FALSE COMMENT '二维码是否已使用',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_id_card (id_card),
  INDEX idx_phone (phone),
  INDEX idx_valid_period (valid_from, valid_until),
  INDEX idx_qrcode_hash (qrcode_hash)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='访客表';

-- 通行记录表
CREATE TABLE IF NOT EXISTS access_records (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'ID',
  visitor_id INT COMMENT '访客ID',
  visitor_name VARCHAR(50) COMMENT '访客姓名',
  visitor_id_card VARCHAR(18) COMMENT '访客身份证(脱敏)',
  device_id INT NOT NULL COMMENT '设备ID',
  access_method ENUM('face', 'qrcode', 'card') NOT NULL COMMENT '通行方式',
  access_result ENUM('success', 'failed') NOT NULL COMMENT '通行结果',
  fail_reason VARCHAR(200) COMMENT '失败原因',
  access_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '通行时间',
  create_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '记录创建时间(设备上传)',
  INDEX idx_visitor_id (visitor_id),
  INDEX idx_device_id (device_id),
  INDEX idx_access_time (access_time),
  INDEX idx_access_result (access_result)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='通行记录表';

-- 操作日志表
CREATE TABLE IF NOT EXISTS operation_logs (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'ID',
  staff_id INT COMMENT '操作人员ID',
  staff_name VARCHAR(50) COMMENT '操作人员姓名',
  operation_type VARCHAR(50) NOT NULL COMMENT '操作类型',
  operation_detail TEXT COMMENT '操作详情',
  ip_address VARCHAR(50) COMMENT 'IP地址',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  INDEX idx_staff_id (staff_id),
  INDEX idx_operation_type (operation_type),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='操作日志表';

-- 初始化默认管理员账号
INSERT INTO staff (username, password, name, role) VALUES
('admin', '$2a$10$YourBcryptHashedPasswordHere', '管理员', 'admin')
ON DUPLICATE KEY UPDATE id=id;
