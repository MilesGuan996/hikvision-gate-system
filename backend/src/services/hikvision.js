const axios = require('axios');
require('dotenv').config();

class HikvisionService {
  constructor() {
    this.baseUrl = process.env.HIKVISION_API_URL;
    this.username = process.env.HIKVISION_USERNAME;
    this.password = process.env.HIKVISION_PASSWORD;
    this.auth = Buffer.from(`${this.username}:${this.password}`).toString('base64');
  }

  /**
   * 远程开门
   */
  async remoteOpenDoor(deviceId) {
    try {
      // 海康ISAPI开门接口
      const response = await axios({
        method: 'PUT',
        url: `${this.baseUrl}/ISAPI/AccessControl/RemoteControl/door/{doorId}/open`,
        headers: {
          'Authorization': `Basic ${this.auth}`,
          'Content-Type': 'application/json'
        },
        data: {
          RemoteControlDoor: {
            doorID: 1
          }
        },
        timeout: 5000
      });

      if (response.status === 200) {
        return { success: true };
      } else {
        return { success: false, message: '开门失败' };
      }
    } catch (error) {
      console.error('海康远程开门失败:', error.message);
      return { success: false, message: error.message };
    }
  }

  /**
   * 添加人脸到设备
   */
  async addFace(deviceId, visitorInfo) {
    try {
      // 生成人员ID（使用时间戳）
      const personId = `visitor_${Date.now()}`;

      // 海康ISAPI添加人员接口
      const response = await axios({
        method: 'POST',
        url: `${this.baseUrl}/ISAPI/AccessControl/UserInfo/Record?format=json`,
        headers: {
          'Authorization': `Basic ${this.auth}`,
          'Content-Type': 'application/json'
        },
        data: {
          UserInfo: {
            employeeNo: personId,
            name: visitorInfo.name,
            userType: 'normal',
            Valid: {
              enable: true,
              beginTime: new Date().toISOString(),
              endTime: new Date(new Date().setHours(23, 59, 59)).toISOString()
            },
            facePicBase64: this.extractBase64Image(visitorInfo.faceImageUrl)
          }
        },
        timeout: 10000
      });

      if (response.status === 200) {
        return personId;
      } else {
        throw new Error('添加人脸失败');
      }
    } catch (error) {
      console.error('海康添加人脸失败:', error.message);
      throw error;
    }
  }

  /**
   * 获取设备状态
   */
  async getDeviceStatus(deviceId) {
    try {
      const response = await axios({
        method: 'GET',
        url: `${this.baseUrl}/ISAPI/System/deviceInfo`,
        headers: {
          'Authorization': `Basic ${this.auth}`
        },
        timeout: 3000
      });

      return {
        online: true,
        model: response.data?.DeviceInfo?.modelNumber,
        serialNumber: response.data?.DeviceInfo?.serialNumber
      };
    } catch (error) {
      return { online: false, error: error.message };
    }
  }

  /**
   * 获取通行记录
   */
  async getAccessRecords(deviceId, startTime, endTime) {
    try {
      const response = await axios({
        method: 'GET',
        url: `${this.baseUrl}/ISAPI/AccessControl/EventRecord/search?format=json`,
        headers: {
          'Authorization': `Basic ${this.auth}`
        },
        params: {
          searchResultPosition: 0,
          maxResults: 100,
          startTime: startTime,
          endTime: endTime
        },
        timeout: 5000
      });

      return response.data?.AccessControlEventRecordList || [];
    } catch (error) {
      console.error('获取通行记录失败:', error.message);
      return [];
    }
  }

  /**
   * 从图片URL提取Base64
   */
  extractBase64Image(imageUrl) {
    // 如果是data URL，提取base64部分
    if (imageUrl.startsWith('data:image')) {
      return imageUrl.split(',')[1];
    }
    // 否则返回空字符串，需要在调用前下载图片并转base64
    return '';
  }

  /**
   * 同步时间规则（预留接口）
   */
  async syncSchedule(deviceId, schedule) {
    // TODO: 实现时间规则同步
    console.log('时间规则同步:', deviceId, schedule);
    return { success: true };
  }
}

const hikvisionService = new HikvisionService();
module.exports = { hikvisionService, HikvisionService };
