// app.js
App({
  globalData: {
    baseUrl: 'http://119.29.57.187:3000/api',
    token: '',
    userInfo: null
  },

  onLaunch() {
    // 检查登录状态
    const token = wx.getStorageSync('token');
    if (token) {
      this.globalData.token = token;
    }
  },

  // 请求封装
  request(options) {
    const { url, method = 'GET', data = {}, needAuth = true } = options;

    // 添加认证头
    const header = {
      'content-type': 'application/json'
    };

    if (needAuth && this.globalData.token) {
      header['Authorization'] = `Bearer ${this.globalData.token}`;
    }

    return new Promise((resolve, reject) => {
      wx.request({
        url: `${this.globalData.baseUrl}${url}`,
        method,
        data,
        header,
        success(res) {
          if (res.statusCode === 200) {
            resolve(res.data);
          } else if (res.statusCode === 401) {
            // Token失效，清除登录状态
            wx.removeStorageSync('token');
            this.globalData.token = '';
            wx.navigateTo({
              url: '/pages/staff/login'
            });
            reject(res.data);
          } else {
            reject(res.data);
          }
        },
        fail(err) {
          wx.showToast({
            title: '网络错误',
            icon: 'none'
          });
          reject(err);
        }
      });
    });
  },

  // 上传图片
  uploadImage(filePath) {
    return new Promise((resolve, reject) => {
      wx.uploadFile({
        url: `${this.globalData.baseUrl}/upload`,
        filePath,
        name: 'file',
        header: {
          'Authorization': `Bearer ${this.globalData.token}`
        },
        success(res) {
          const data = JSON.parse(res.data);
          if (data.success) {
            resolve(data.url);
          } else {
            reject(data.error);
          }
        },
        fail(err) {
          reject(err);
        }
      });
    });
  }
});
