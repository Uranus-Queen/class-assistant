import { Method } from 'alova'
import alovaInstance from './core/instance'

export { alovaInstance }

let _token = ''

export function setApiToken(t: string) { _token = t }

function m(type: string, url: string, config?: Record<string, any>, data?: any) {
  const headers: Record<string, string> = {}
  if (_token) headers['Authorization'] = `Bearer ${_token}`
  return new Method(type, alovaInstance, url, {
    ...config,
    headers: { ...headers, ...(config?.headers || {}) },
  }, data)
}

function upload(url: string, filePath: string): Promise<any> {
  return new Promise((resolve, reject) => {
    uni.uploadFile({
      url: `http://localhost:8080${url}`,
      filePath,
      name: 'file',
      header: _token ? { Authorization: `Bearer ${_token}` } : {},
      success: (res: any) => {
        try { resolve(JSON.parse(res.data)) }
        catch { resolve(res.data) }
      },
      fail: reject,
    })
  })
}

export const classApi = {
  login: (openid: string, nickname: string, avatar: string) =>
    m('POST', '/api/user/login', {}, { openid, nickname, avatar }),

  getUserInfo: () =>
    m('GET', '/api/user/info'),

  createClass: (data: { name: string; school: string; department: string; grade: string }) =>
    m('POST', '/api/class/create', {}, data),

  joinClass: (inviteCode: string) =>
    m('POST', '/api/class/join', {}, { invite_code: inviteCode }),

  getClassDetail: (id: string) =>
    m('GET', `/api/class/${id}`),

  getClassMembers: (id: string) =>
    m('GET', `/api/class/${id}/members`),

  getUserClasses: () =>
    m('GET', '/api/user/classes'),

  createHomework: (classId: string, data: any) =>
    m('POST', `/api/class/${classId}/homework`, {}, data),

  getHomeworkList: (classId: string) =>
    m('GET', `/api/class/${classId}/homework`),

  getSubmissions: (homeworkId: string) =>
    m('GET', `/api/homework/${homeworkId}/submissions`),

  getMySubmission: (homeworkId: string) =>
    m('GET', `/api/homework/${homeworkId}/my-submission`),

  createFolder: (classId: string, data: { name: string; parent_id?: string }) =>
    m('POST', `/api/class/${classId}/resource/folder`, {}, data),

  getFolders: (classId: string) =>
    m('GET', `/api/class/${classId}/resource/folders`),

  getFiles: (classId: string, folderId: string) =>
    m('GET', `/api/class/${classId}/resource/files/${folderId}`),

  downloadFile: (fileId: string) =>
    m('GET', `/api/resource/file/${fileId}/download`),

  createVote: (classId: string, data: any) =>
    m('POST', `/api/class/${classId}/vote`, {}, data),

  getVotes: (classId: string) =>
    m('GET', `/api/class/${classId}/votes`),

  getVoteDetail: (voteId: string) =>
    m('GET', `/api/vote/${voteId}`),

  castVote: (voteId: string, optionIndexes: number[]) =>
    m('POST', `/api/vote/${voteId}/vote`, {}, { option_indexes: optionIndexes }),

  getVoteResults: (voteId: string) =>
    m('GET', `/api/vote/${voteId}/results`),

  createNotification: (classId: string, data: { title: string; content: string }) =>
    m('POST', `/api/class/${classId}/notification`, {}, data),

  getNotifications: (classId: string) =>
    m('GET', `/api/class/${classId}/notifications`),

  markNotificationRead: (notificationId: string) =>
    m('POST', `/api/notification/${notificationId}/read`),

  submitHomework: (id: string, filePath: string) =>
    upload(`/api/homework/${id}/submit`, filePath),

  uploadResource: (classId: string, folderId: string, filePath: string) =>
    upload(`/api/class/${classId}/resource/upload?folder_id=${folderId}`, filePath),
}
