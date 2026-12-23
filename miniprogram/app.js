const auth = require('./utils/auth');

function captureInvite(query) {
  if (query && query.invite) {
    wx.setStorageSync('ca_pending_invite', String(query.invite).toUpperCase());
  }
}

App({
  globalData: {
    user: null,
  },
  onLaunch(options) {
    this.globalData.user = auth.getUser();
    captureInvite(options && options.query);
  },
  onShow(options) {
    captureInvite(options && options.query);
  },
});
