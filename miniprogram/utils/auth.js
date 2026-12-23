const TOKEN_KEY = 'ca_token';
const USER_KEY = 'ca_user';

function getToken() {
  return wx.getStorageSync(TOKEN_KEY) || '';
}

function getUser() {
  return wx.getStorageSync(USER_KEY) || null;
}

function setSession(token, user) {
  wx.setStorageSync(TOKEN_KEY, token || '');
  wx.setStorageSync(USER_KEY, user || null);
  const app = getApp();
  if (app) app.globalData.user = user || null;
}

function clearSession() {
  wx.removeStorageSync(TOKEN_KEY);
  wx.removeStorageSync(USER_KEY);
  const app = getApp();
  if (app) app.globalData.user = null;
}

function requireLogin() {
  if (getToken()) return true;
  wx.reLaunch({ url: '/pages/login/login' });
  return false;
}

module.exports = {
  getToken,
  getUser,
  setSession,
  clearSession,
  requireLogin,
};
