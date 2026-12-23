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
  const raw = String(name || 'file').replace(/[\\/]/g, '_') || 'file';
  if (raw.length <= 80) return raw;
  const extMatch = raw.match(/(\.[A-Za-z0-9]{1,10})$/);
  const ext = extMatch ? extMatch[1] : '';
  return `${raw.slice(0, Math.max(1, 80 - ext.length))}${ext}`;
}

function prepareUploadPath(file) {
  const fs = wx.getFileSystemManager();
  const dir = `${wx.env.USER_DATA_PATH}/ca_upload_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  const filePath = `${dir}/${safeFileName(file.name)}`;
  try {
    fs.mkdirSync(dir);
    fs.copyFileSync(file.path, filePath);
    return { filePath, dir, copied: true };
  } catch (e) {
    try {
      fs.unlinkSync(filePath);
    } catch (cleanupErr) {
      // 副本可能尚未写出。
    }
    try {
      fs.rmdirSync(dir);
    } catch (cleanupErr) {
      // 目录可能尚未创建成功。
    }
    return { filePath: file.path, dir: '', copied: false };
  }
}

function cleanupUploadCopy(prepared) {
  if (!prepared || !prepared.copied) return;
  const fs = wx.getFileSystemManager();
  try {
    fs.unlinkSync(prepared.filePath);
  } catch (e) {
    // 上传结束后尽力删除临时副本。
  }
  try {
    fs.rmdirSync(prepared.dir);
  } catch (e) {
    // 目录清理失败不影响本次上传结果。
  }
}

function upload(url, file) {
  const prepared = typeof file === 'string' ? { filePath: file, copied: false } : prepareUploadPath(file);
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${API_BASE}${url}`,
      filePath: prepared.filePath,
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
      complete() {
        cleanupUploadCopy(prepared);
      },
    });
  });
}

function fileExt(name) {
  const match = String(name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
  return match ? match[1] : '';
}

const activeNamedDownloads = {};
let retainedNamedDownload = '';

function cleanupNamedDownloads() {
  const fs = wx.getFileSystemManager();
  const root = wx.env.USER_DATA_PATH;
  try {
    const names = fs.readdirSync(root) || [];
    names.forEach((name) => {
      if (!String(name).startsWith('ca_dl_')) return;
      const path = `${root}/${name}`;
      if (activeNamedDownloads[path] || path === retainedNamedDownload) return;
      try {
        fs.unlinkSync(path);
      } catch (e) {
        // 旧的预览副本删不掉时，继续处理当前下载。
      }
    });
  } catch (e) {
    // 读目录失败不影响本次打开。
  }
}

function ensureNamedDownloadPath(tempFilePath, fileName) {
  const ext = fileExt(fileName);
  if (!ext) return tempFilePath;
  if (String(tempFilePath || '').toLowerCase().endsWith(`.${ext}`)) return tempFilePath;
  cleanupNamedDownloads();
  const dest = `${wx.env.USER_DATA_PATH}/ca_dl_${Date.now()}_${Math.random().toString(16).slice(2)}_${safeFileName(fileName)}`;
  try {
    wx.getFileSystemManager().copyFileSync(tempFilePath, dest);
    activeNamedDownloads[dest] = true;
    return dest;
  } catch (e) {
    return tempFilePath;
  }
}

function releaseNamedDownload(path) {
  if (!path || !activeNamedDownloads[path]) return;
  delete activeNamedDownloads[path];
  retainedNamedDownload = path;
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
        const localPath = ensureNamedDownloadPath(res.tempFilePath, fileName);
        const ext = fileExt(fileName);
        const imageExts = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp'];
        if (imageExts.includes(ext)) {
          wx.previewImage({
            urls: [localPath],
            success() {
              releaseNamedDownload(localPath);
              resolve(res);
            },
            fail() {
              releaseNamedDownload(localPath);
              reject(new Error('无法预览图片'));
            },
          });
          return;
        }
        wx.openDocument({
          filePath: localPath,
          fileType: ext || undefined,
          showMenu: true,
          success() {
            releaseNamedDownload(localPath);
            resolve(res);
          },
          fail() {
            wx.getFileSystemManager().saveFile({
              tempFilePath: res.tempFilePath,
              success() {
                releaseNamedDownload(localPath);
                wx.showToast({ title: '已保存到本地', icon: 'success' });
                resolve(res);
              },
              fail() {
                releaseNamedDownload(localPath);
                reject(new Error('无法打开文件'));
              },
            });
          },
        });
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
