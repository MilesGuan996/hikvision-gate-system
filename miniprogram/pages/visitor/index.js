// pages/visitor/index.js
const app = getApp();

Page({
  data: {
    name: '',
    idCard: '',
    phone: '',
    selectedMethod: '',
    canSubmit: false,
    submitting: false
  },

  // 姓名输入
  onNameInput(e) {
    this.setData({
      name: e.detail.value
    });
    this.validateForm();
  },

  // 身份证输入
  onIdCardInput(e) {
    this.setData({
      idCard: e.detail.value
    });
    this.validateForm();
  },

  // 手机号输入
  onPhoneInput(e) {
    this.setData({
      phone: e.detail.value
    });
    this.validateForm();
  },

  // 选择人脸登记
  selectFace() {
    this.setData({
      selectedMethod: 'face'
    });
  },

  // 选择二维码
  selectQrcode() {
    this.setData({
      selectedMethod: 'qrcode'
    });
  },

  // 表单验证
  validateForm() {
    const { name, idCard, phone } = this.data;

    let isValid = false;

    if (name && idCard && phone) {
      // 身份证号校验
      const idCardValid = /^\d{17}[\dXx]$/.test(idCard);
      // 手机号校验
      const phoneValid = /^1[3-9]\d{9}$/.test(phone);

      isValid = idCardValid && phoneValid;
    }

    this.setData({
      canSubmit: isValid
    });
  },

  // 提交登记
  async submit() {
    const { name, idCard, phone, selectedMethod, canSubmit, submitting } = this.data;

    if (!canSubmit || submitting) return;

    this.setData({
      submitting: true
    });

    try {
      if (selectedMethod === 'face') {
        // 跳转到人脸登记页面
        wx.navigateTo({
          url: `/pages/visitor/face-register?name=${name}&idCard=${idCard}&phone=${phone}`
        });
      } else if (selectedMethod === 'qrcode') {
        // 直接生成二维码
        await this.registerQrcode();
      } else {
        wx.showToast({
          title: '请选择通行方式',
          icon: 'none'
        });
      }
    } catch (error) {
      console.error('提交失败:', error);
    } finally {
      this.setData({
        submitting: false
      });
    }
  },

  // 二维码登记
  async registerQrcode() {
    const { name, idCard, phone } = this.data;

    wx.showLoading({
      title: '生成中...'
    });

    try {
      const res = await app.request({
        url: '/visitor/qrcode',
        method: 'POST',
        data: {
          name,
          idCard,
          phone
        },
        needAuth: false
      });

      if (res.success) {
        // 跳转到二维码结果页面
        wx.redirectTo({
          url: `/pages/visitor/qrcode-result?qrcode=${encodeURIComponent(res.data.qrcode)}&validUntil=${res.data.validUntil}`
        });
      } else {
        wx.showToast({
          title: res.error || '生成失败',
          icon: 'none'
        });
      }
    } catch (error) {
      wx.showToast({
        title: '网络错误',
        icon: 'none'
      });
    } finally {
      wx.hideLoading();
    }
  }
});
