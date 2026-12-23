const { request, toastError } = require('../../utils/request');
const auth = require('../../utils/auth');

Page({
  data: {
    loading: true,
    classes: [],
    dialog: '',
    name: '',
    school: '',
    code: '',
    submitting: false,
  },

  onLoad(query) {
    if (query.invite) {
      wx.setStorageSync('ca_pending_invite', String(query.invite).toUpperCase());
    }
  },

  onShow() {
    if (!auth.requireLogin()) return;
    const invite = wx.getStorageSync('ca_pending_invite');
    if (invite) {
      wx.removeStorageSync('ca_pending_invite');
      this.setData({ dialog: 'join', code: String(invite).toUpperCase() });
    }
    this.load();
  },

  onPullDownRefresh() {
    this.load().finally(() => wx.stopPullDownRefresh());
  },

  async load() {
    this.setData({ loading: true });
    try {
      const data = await request({ url: '/api/class' });
      this.setData({ classes: data.classes || [], loading: false });
    } catch (err) {
      this.setData({ loading: false });
      toastError(err);
    }
  },

  openCreate() {
    this.setData({ dialog: 'create', name: '', school: '' });
  },

  openJoin() {
    this.setData({ dialog: 'join', code: '' });
  },

  closeDialog() {
    this.setData({ dialog: '' });
  },

  noop() {},

  onName(e) {
    this.setData({ name: e.detail.value });
  },

  onSchool(e) {
    this.setData({ school: e.detail.value });
  },

  onCode(e) {
    this.setData({ code: (e.detail.value || '').toUpperCase() });
  },

  openClass(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/class/class?id=${id}` });
  },

  async submitDialog() {
    if (this.data.submitting) return;
    this.setData({ submitting: true });
    try {
      if (this.data.dialog === 'create') {
        if (!this.data.name.trim()) throw new Error('请填写班级名称');
        await request({
          url: '/api/class',
          method: 'POST',
          data: { name: this.data.name.trim(), school: this.data.school.trim() || undefined },
        });
        wx.showToast({ title: '班级已创建', icon: 'success' });
      } else {
        if (this.data.code.trim().length !== 6) throw new Error('请输入 6 位邀请码');
        await request({
          url: '/api/class/join',
          method: 'POST',
          data: { invite_code: this.data.code.trim() },
        });
        wx.showToast({ title: '已加入班级', icon: 'success' });
      }
      this.setData({ dialog: '' });
      await this.load();
    } catch (err) {
      toastError(err);
    } finally {
      this.setData({ submitting: false });
    }
  },
});
