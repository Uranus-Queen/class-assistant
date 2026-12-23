const { API_BASE } = require('./config');
const auth = require('./auth');

function isAuthEndpoint(url) {
  return url === '/api/auth/login' || url === '/api/auth/register';
}

function handleUnauthorized(url, body, reject) {
  if (!isAuthEndpoint(url)) {
    auth.clearSession();
    wx.reLaunch({ url: '/pages/login/login' });
  }
  reject(new Error((body && body.error) || '未登录'));
}

function request({ url, method = 'GET', data }) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${API_BASE}${url}`,
      method,
      data,
      header: {
        'content-type': 'application/json',
        Authorization: auth.getToken() ? `Bearer ${auth.getToken()}` : '',
      },
      success(res) {
        const body = res.data || {};
        if (res.statusCode === 401) {
          handleUnauthorized(url, body, reject);
          return;
        }
        if (res.statusCode >= 400) {
          reject(new Error(body.error || '请求失败'));
          return;
        }
        resolve(body);
      },
      fail(err) {
        reject(new Error(err.errMsg || '网络错误'));
      },
    });
  });
}

function safeFileName(name) {
  return String(name || 'file')
    .replace(/[\\/]/g, '_')
    .slice(0, 80);
}

function prepareUploadPath(file) {
  const fs = wx.getFileSystemManager();
  const dest = `${wx.env.USER_DATA_PATH}/${Date.now()}_${safeFileName(file.name)}`;
  fs.copyFileSync(file.path, dest);
  return dest;
}

function upload(url, file) {
  const filePath = typeof file === 'string' ? file : prepareUploadPath(file);
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${API_BASE}${url}`,
      filePath,
      name: 'file',
      header: {
        Authorization: auth.getToken() ? `Bearer ${auth.getToken()}` : '',
      },
      success(res) {
        let body = {};
        try {
          body = JSON.parse(res.data || '{}');
        } catch (e) {
          body = {};
        }
        if (res.statusCode === 401) {
          handleUnauthorized(url, body, reject);
          return;
        }
        if (res.statusCode >= 400) {
          reject(new Error(body.error || '上传失败'));
          return;
        }
        resolve(body);
      },
      fail(err) {
        reject(new Error(err.errMsg || '上传失败'));
      },
    });
  });
}

function fileExt(name) {
  const match = String(name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
  return match ? match[1] : '';
}

function download(url, fileName) {
  return new Promise((resolve, reject) => {
    wx.downloadFile({
      url: `${API_BASE}${url}`,
      header: {
        Authorization: auth.getToken() ? `Bearer ${auth.getToken()}` : '',
      },
      success(res) {
        if (res.statusCode !== 200) {
          reject(new Error('下载失败'));
          return;
        }
        const ext = fileExt(fileName);
        const imageExts = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp'];
        if (imageExts.includes(ext)) {
          wx.previewImage({
            urls: [res.tempFilePath],
            fail() {
              reject(new Error('无法预览图片'));
            },
          });
          resolve(res);
          return;
        }
        wx.openDocument({
          filePath: res.tempFilePath,
          fileType: ext || undefined,
          showMenu: true,
          fail() {
            wx.getFileSystemManager().saveFile({
              tempFilePath: res.tempFilePath,
              success() {
                wx.showToast({ title: '已保存到本地', icon: 'success' });
              },
              fail() {
                reject(new Error('无法打开文件'));
              },
            });
          },
        });
        resolve(res);
      },
      fail(err) {
        reject(new Error(err.errMsg || '下载失败'));
      },
    });
  });
}

function toastError(err) {
  wx.showToast({
    title: (err && err.message) || '操作失败',
    icon: 'none',
  });
}

module.exports = {
  request,
  upload,
  download,
  toastError,
};
