const { request, toastError } = require('../../utils/request');
const auth = require('../../utils/auth');

Page({
  data: {
    user: {},
  },

  onShow() {
    if (!auth.requireLogin()) return;
    this.setData({ user: auth.getUser() || {} });
    this.refresh();
  },

  async refresh() {
    try {
      const data = await request({ url: '/api/auth/me' });
      if (data.user) {
        auth.setSession(auth.getToken(), data.user);
        this.setData({ user: data.user });
      }
    } catch (err) {
      toastError(err);
    }
  },

  async logout() {
    try {
      await request({ url: '/api/auth/logout', method: 'POST' });
    } catch (e) {
      // 本地会话仍需清掉，避免小程序继续带着旧令牌。
    }
    auth.clearSession();
    wx.reLaunch({ url: '/pages/login/login' });
  },
});
