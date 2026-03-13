const crypto = require('crypto');
const axios = require('axios');
require('dotenv').config();

class COSService {
  constructor() {
    this.secretId = process.env.COS_SECRET_ID;
    this.secretKey = process.env.COS_SECRET_KEY;
    this.bucket = process.env.COS_BUCKET;
    this.region = process.env.COS_REGION;
  }

  /**
   * 上传Base64图片到COS
   */
  async uploadBase64(base64Data, key) {
    try {
      // 如果是data URL，提取base64部分
      let base64String = base64Data;
      if (base64Data.startsWith('data:image')) {
        base64String = base64Data.split(',')[1];
      }

      // 转换为Buffer
      const buffer = Buffer.from(base64String, 'base64');

      // 生成签名
      const host = `${this.bucket}.cos.${this.region}.myqcloud.com`;
      const path = `/${key}`;
      const date = new Date().toUTCString();
      const authorization = this.generateAuthorization('PUT', path, date, buffer.length);

      // 上传到COS
      const url = `https://${host}${path}`;
      const response = await axios.put(url, buffer, {
        headers: {
          'Authorization': authorization,
          'Date': date,
          'Content-Type': 'image/jpeg',
          'Content-Length': buffer.length
        }
      });

      if (response.status === 200) {
        return url;
      } else {
        throw new Error('上传失败');
      }
    } catch (error) {
      console.error('COS上传失败:', error.message);
      throw error;
    }
  }

  /**
   * 生成COS签名
   */
  generateAuthorization(method, path, date, contentLength) {
    const signTime = Math.floor(Date.now() / 1000);
    const expired = 600; // 10分钟

    const httpString = `${method}\n${path}\n\nhost=${this.bucket}.cos.${this.region}.myqcloud.com\n`;
    const sha1HttpString = crypto.createHash('sha1').update(httpString).digest('hex');

    const stringToSign = `sha1\n${signTime};${signTime + expired}\n${sha1HttpString}\n`;

    const signKey = crypto
      .createHmac('sha1', this.secretKey)
      .update(signTime.toString())
      .digest('hex');

    const signature = crypto
      .createHmac('sha1', signKey)
      .update(stringToSign)
      .digest('hex');

    return `q-sign-algorithm=sha1&q-ak=${this.secretId}&q-sign-time=${signTime};${signTime + expired}&q-key-time=${signTime};${signTime + expired}&q-header-list=&q-url-param-list=&q-signature=${signature}`;
  }

  /**
   * 删除文件
   */
  async deleteFile(key) {
    try {
      const host = `${this.bucket}.cos.${this.region}.myqcloud.com`;
      const path = `/${key}`;
      const date = new Date().toUTCString();
      const authorization = this.generateAuthorization('DELETE', path, date, 0);

      const url = `https://${host}${path}`;
      await axios.delete(url, {
        headers: {
          'Authorization': authorization,
          'Date': date
        }
      });

      return true;
    } catch (error) {
      console.error('COS删除失败:', error.message);
      return false;
    }
  }
}

const cosService = new COSService();

/**
 * 上传图片到COS
 */
async function uploadToCOS(base64Data, key) {
  return await cosService.uploadBase64(base64Data, key);
}

module.exports = { COSService, cosService, uploadToCOS };
