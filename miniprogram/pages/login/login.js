const { request, toastError } = require('../../utils/request');
const auth = require('../../utils/auth');

Page({
  data: {
    mode: 'login',
    username: '',
    password: '',
    nickname: '',
    loading: false,
  },

  onShow() {
    if (auth.getToken()) {
      wx.switchTab({ url: '/pages/classes/classes' });
    }
  },

  switchLogin() {
    this.setData({ mode: 'login' });
  },

  switchRegister() {
    this.setData({ mode: 'register' });
  },

  onUsername(e) {
    this.setData({ username: e.detail.value });
  },

  onPassword(e) {
    this.setData({ password: e.detail.value });
  },

  onNickname(e) {
    this.setData({ nickname: e.detail.value });
  },

  async submit() {
    const { mode, username, password, nickname } = this.data;
    if (!username || !password) {
      wx.showToast({ title: '请填写用户名和密码', icon: 'none' });
      return;
    }
    this.setData({ loading: true });
    try {
      const url = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login'
          ? { username, password }
          : { username, password, nickname: nickname || undefined };
      const data = await request({ url, method: 'POST', data: payload });
      if (!data.token) {
        throw new Error('登录成功但未返回令牌');
      }
      auth.setSession(data.token, data.user);
      wx.switchTab({ url: '/pages/classes/classes' });
    } catch (err) {
      toastError(err);
    } finally {
      this.setData({ loading: false });
    }
  },
});
