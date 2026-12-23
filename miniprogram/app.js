const auth = require('./utils/auth');
const { cleanupNamedDownloads } = require('./utils/request');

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
    cleanupNamedDownloads();
    captureInvite(options && options.query);
  },
  onShow(options) {
    captureInvite(options && options.query);
  },
});
