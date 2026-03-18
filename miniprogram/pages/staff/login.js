// pages/staff/login.js
const app = getApp();

Page({
  data: {
    username: '',
    password: '',
    baseUrl: 'http://119.29.57.187:3000/api'
  },

  onLoad() {
    // 检查是否已登录
    const token = wx.getStorageSync('token');
    if (token) {
      app.globalData.token = token;
      wx.switchTab({
        url: '/pages/staff/index'
      });
    }
  },

  // 输入用户名
  onInputUsername(e) {
    this.setData({
      username: e.detail.value
    });
  },

  // 输入密码
  onInputPassword(e) {
    this.setData({
      password: e.detail.value
    });
  },

  // 登录
  async onLogin() {
    const { username, password, baseUrl } = this.data;

    // 校验输入
    if (!username || !password) {
      wx.showToast({
        title: '请输入用户名和密码',
        icon: 'none'
      });
      return;
    }

    wx.showLoading({
      title: '登录中...'
    });

    try {
      const res = await wx.request({
        url: `${baseUrl}/staff/login`,
        method: 'POST',
        data: {
          username: username,
          password: password
        },
        header: {
          'content-type': 'application/json'
        }
      });

      wx.hideLoading();

      if (res.statusCode === 200 && res.data.success) {
        // 保存 token
        const token = res.data.data.token;
        const userInfo = res.data.data.staff;
        
        wx.setStorageSync('token', token);
        wx.setStorageSync('userInfo', userInfo);
        
        app.globalData.token = token;
        app.globalData.userInfo = userInfo;

        wx.showToast({
          title: '登录成功',
          icon: 'success'
        });

        // 跳转到管理首页
        setTimeout(() => {
          wx.switchTab({
            url: '/pages/staff/index'
          });
        }, 1500);
      } else {
        wx.showToast({
          title: res.data.error || '登录失败',
          icon: 'none'
        });
      }
    } catch (error) {
      wx.hideLoading();
      console.error('登录失败:', error);
      
      let errorMsg = '登录失败';
      if (error.statusCode === 400) {
        errorMsg = '请求参数错误';
      } else if (error.statusCode === 401) {
        errorMsg = '用户名或密码错误';
      } else if (error.statusCode === 500) {
        errorMsg = '服务器错误';
      }
      
      wx.showToast({
        title: errorMsg,
        icon: 'none'
      });
    }
  }
});
